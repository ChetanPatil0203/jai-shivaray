const { pool } = require('../config/db');
const {
  computeInitials,
  doTimeSlotsOverlap,
  normalizeDateKey,
  normalizePhoneDigits,
  toDateKey,
} = require('../db/mappers');
const { getBootstrapData } = require('./bootstrapService');

async function syncFromDevice(adminId, payload = {}) {
  const hasLocalEdits = Boolean(payload.hasLocalEdits);
  const deletedBlocks = Array.isArray(payload.deletedBlocks) ? payload.deletedBlocks : [];
  const deletedMembershipIds = Array.isArray(payload.deletedMembershipIds) ? payload.deletedMembershipIds : [];
  const deletedExpenseIds = Array.isArray(payload.deletedExpenseIds) ? payload.deletedExpenseIds : [];

  if (
    !hasLocalEdits &&
    deletedBlocks.length === 0 &&
    deletedMembershipIds.length === 0 &&
    deletedExpenseIds.length === 0
  ) {
    const fresh = await getBootstrapData(adminId);
    return { synced: true, ...fresh };
  }

  const bookings = Array.isArray(payload.bookings) ? payload.bookings : [];
  const customers = Array.isArray(payload.customers) ? payload.customers : [];
  const blockedByDate = payload.blockedByDate && typeof payload.blockedByDate === 'object' ? payload.blockedByDate : {};
  const memberships = Array.isArray(payload.memberships) ? payload.memberships : [];
  const expenses = Array.isArray(payload.expenses) ? payload.expenses : [];
  const notifications = Array.isArray(payload.notifications) ? payload.notifications : [];
  const activities = Array.isArray(payload.activities) ? payload.activities : [];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Sync Customers (dedupe by phone digits cleanly)
    const [existingCustRows] = await conn.query('SELECT id, phone FROM customers');
    const phoneToCustId = {};
    let maxCustNum = 208;
    for (const c of existingCustRows) {
      const digits = normalizePhoneDigits(c.phone);
      if (digits) phoneToCustId[digits] = c.id;
      const n = Number(String(c.id).replace(/\D/g, ''));
      if (!Number.isNaN(n) && n > maxCustNum) maxCustNum = n;
    }

    for (const c of customers) {
      const digits = normalizePhoneDigits(c?.phone);
      const cleanName = String(c?.name || '').trim();
      const cleanPhone = String(c?.phone || '').trim();
      if (!digits || !cleanName) continue;

      let targetCustId = phoneToCustId[digits];
      if (!targetCustId) {
        const candidateId = String(c?.id || '').trim();
        const idTaken = candidateId && existingCustRows.some((r) => r.id === candidateId);
        if (candidateId && !idTaken) {
          targetCustId = candidateId;
        } else {
          maxCustNum += 1;
          targetCustId = `C-${maxCustNum}`;
        }
        phoneToCustId[digits] = targetCustId;
        existingCustRows.push({ id: targetCustId, phone: cleanPhone });

        await conn.query(
          `INSERT INTO customers (id, name, phone, bookings_count, total_spent, last_visit, favorite_slot, tier)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             name = VALUES(name),
             bookings_count = GREATEST(bookings_count, VALUES(bookings_count)),
             total_spent = GREATEST(total_spent, VALUES(total_spent)),
             last_visit = VALUES(last_visit),
             favorite_slot = VALUES(favorite_slot),
             tier = VALUES(tier)`,
          [
            targetCustId,
            cleanName,
            cleanPhone,
            Number(c.bookings || 0),
            Number(c.spent || 0),
            normalizeDateKey(c.lastVisit || toDateKey(0)),
            String(c.favoriteSlot || '6:00 – 7:00 PM'),
            String(c.tier || 'New'),
          ],
        );
      } else {
        await conn.query(
          `UPDATE customers
           SET name = ?,
               bookings_count = GREATEST(bookings_count, ?),
               total_spent = GREATEST(total_spent, ?),
               last_visit = ?,
               favorite_slot = ?,
               tier = ?
           WHERE id = ?`,
          [
            cleanName,
            Number(c.bookings || 0),
            Number(c.spent || 0),
            normalizeDateKey(c.lastVisit || toDateKey(0)),
            String(c.favoriteSlot || '6:00 – 7:00 PM'),
            String(c.tier || 'New'),
            targetCustId,
          ],
        );
      }
    }

    // 2. Sync Bookings (collision-safe ID resolution & overlap guard for multi-staff)
    const [existingBookingRows] = await conn.query('SELECT * FROM bookings');
    let maxBookingNum = 1052;
    for (const eb of existingBookingRows) {
      const n = Number(String(eb.id).replace(/\D/g, ''));
      if (!Number.isNaN(n) && n > maxBookingNum) maxBookingNum = n;
    }

    for (const b of bookings) {
      const rawId = String(b?.id || '').trim();
      if (!rawId || !b?.customer || !b?.phone || !b?.time) continue;
      const dateKey = normalizeDateKey(b.date || toDateKey(0));
      const timeSlot = String(b.time);
      const digits = normalizePhoneDigits(b.phone);

      let targetId = rawId;
      const existingById = existingBookingRows.find((eb) => eb.id === rawId);
      const isTemporaryOfflineId = rawId.startsWith('JSK-OFF-');
      const idBelongsToDifferentBooking =
        existingById &&
        (existingById.booking_date !== dateKey ||
          normalizePhoneDigits(existingById.phone) !== digits);

      if (isTemporaryOfflineId || idBelongsToDifferentBooking) {
        // Avoid overwriting another staff member's booking; check if already synced by slot+phone
        const matchingServerRow = existingBookingRows.find(
          (eb) =>
            eb.booking_date === dateKey &&
            eb.time_slot === timeSlot &&
            normalizePhoneDigits(eb.phone) === digits,
        );
        if (matchingServerRow) {
          targetId = matchingServerRow.id;
        } else {
          // If an active booking already occupies this overlapping slot on server, skip duplicate
          const conflict = existingBookingRows.some(
            (eb) =>
              eb.booking_date === dateKey &&
              eb.status !== 'Cancelled' &&
              doTimeSlotsOverlap(eb.time_slot, timeSlot),
          );
          if (conflict && b.status !== 'Cancelled') {
            continue;
          }
          maxBookingNum += 1;
          targetId = `JSK-${maxBookingNum}`;
        }
      }

      let custId = phoneToCustId[digits] || null;
      if (!custId && digits) {
        maxCustNum += 1;
        custId = `C-${maxCustNum}`;
        phoneToCustId[digits] = custId;
        await conn.query(
          `INSERT IGNORE INTO customers (id, name, phone, bookings_count, total_spent, last_visit, favorite_slot, tier)
           VALUES (?, ?, ?, 1, ?, ?, ?, 'New')`,
          [
            custId,
            String(b.customer).trim(),
            String(b.phone).trim(),
            b.payment === 'Paid' ? Number(b.amount || 0) : 0,
            dateKey,
            timeSlot,
          ],
        );
      }

      const addonsJson = Array.isArray(b.addons) && b.addons.length ? JSON.stringify(b.addons) : null;
      const addonsTotal = Number(b.addonsTotal || 0);
      const amount = Number(b.amount || 300);
      const courtFee = Number(b.courtFee ?? Math.max(0, amount - addonsTotal));
      const status = ['Confirmed', 'Pending', 'Cancelled'].includes(b.status) ? b.status : 'Confirmed';
      const source = ['WhatsApp', 'Manual'].includes(b.source) ? b.source : 'WhatsApp';
      const paymentStatus = b.payment === 'Paid' ? 'Paid' : 'Unpaid';
      const paymentMethod = b.method === 'Online / QR' ? 'Online / QR' : 'Cash';

      await conn.query(
        `INSERT INTO bookings
          (id, customer_id, customer_name, phone, booking_date, time_slot, court, status, source, court_fee, addons_json, addons_total, amount, payment_status, payment_method, payment_note, payment_screenshot, created_label, paid_at_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           customer_id = VALUES(customer_id),
           customer_name = VALUES(customer_name),
           status = VALUES(status),
           court_fee = VALUES(court_fee),
           addons_json = VALUES(addons_json),
           addons_total = VALUES(addons_total),
           amount = VALUES(amount),
           payment_status = VALUES(payment_status),
           payment_method = VALUES(payment_method),
           payment_note = VALUES(payment_note),
           payment_screenshot = COALESCE(VALUES(payment_screenshot), payment_screenshot),
           paid_at_label = VALUES(paid_at_label)`,
        [
          targetId,
          custId,
          String(b.customer).trim(),
          String(b.phone).trim(),
          dateKey,
          timeSlot,
          String(b.court || 'Court 1'),
          status,
          source,
          courtFee,
          addonsJson,
          addonsTotal,
          amount,
          paymentStatus,
          paymentMethod,
          b.paymentNote || null,
          b.paymentScreenshot ? String(b.paymentScreenshot) : null,
          String(b.createdAt || 'Just now'),
          b.paidAt || null,
        ],
      );

      if (!existingBookingRows.some((eb) => eb.id === targetId)) {
        existingBookingRows.push({
          id: targetId,
          booking_date: dateKey,
          time_slot: timeSlot,
          phone: String(b.phone).trim(),
          status,
        });
      }
    }

    // 3. Sync Blocked Slots (deletions then upserts)
    for (const del of deletedBlocks) {
      if (del?.date && del?.time) {
        await conn.query('DELETE FROM blocked_slots WHERE slot_date = ? AND time_slot = ?', [
          normalizeDateKey(del.date),
          String(del.time),
        ]);
      }
    }
    for (const [rawDate, slotMap] of Object.entries(blockedByDate)) {
      if (!slotMap || typeof slotMap !== 'object') continue;
      const dateKey = normalizeDateKey(rawDate);
      for (const [timeSlot, reason] of Object.entries(slotMap)) {
        if (!reason) continue;
        await conn.query(
          `INSERT INTO blocked_slots (slot_date, time_slot, reason)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE reason = VALUES(reason)`,
          [dateKey, String(timeSlot), String(reason)],
        );
      }
    }

    // 4. Sync Memberships
    if (deletedMembershipIds.length) {
      await conn.query('DELETE FROM memberships WHERE id IN (?)', [deletedMembershipIds]);
    }
    for (const m of memberships) {
      if (!m?.id || !m?.customer || !m?.phone || !m?.timeSlot) continue;
      const digits = normalizePhoneDigits(m.phone);
      const status = ['Active', 'Paused', 'Expired'].includes(m.status) ? m.status : 'Active';
      await conn.query(
        `INSERT INTO memberships
          (id, customer_id, customer_name, phone, time_slot, plan_name, monthly_fee, start_date, end_date, status, payment_status, payment_method)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           status = VALUES(status),
           end_date = VALUES(end_date),
           monthly_fee = VALUES(monthly_fee),
           payment_status = VALUES(payment_status),
           payment_method = VALUES(payment_method)`,
        [
          String(m.id),
          phoneToCustId[digits] || null,
          String(m.customer).trim(),
          String(m.phone).trim(),
          String(m.timeSlot),
          String(m.planName || 'Monthly Pass'),
          Number(m.monthlyFee || 2500),
          normalizeDateKey(m.startDate || toDateKey(0)),
          normalizeDateKey(m.endDate || toDateKey(30)),
          status,
          m.payment === 'Unpaid' ? 'Unpaid' : 'Paid',
          m.method === 'Cash' ? 'Cash' : 'Online / QR',
        ],
      );
    }

    // 5. Sync Expenses
    if (deletedExpenseIds.length) {
      await conn.query('DELETE FROM expenses WHERE id IN (?)', [deletedExpenseIds]);
    }
    for (const e of expenses) {
      if (!e?.id || !e?.title) continue;
      await conn.query(
        `INSERT INTO expenses (id, title, category, amount, expense_date, note)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           category = VALUES(category),
           amount = VALUES(amount),
           expense_date = VALUES(expense_date),
           note = VALUES(note)`,
        [
          String(e.id),
          String(e.title).trim(),
          String(e.category || 'Other'),
          Number(e.amount || 0),
          normalizeDateKey(e.date || toDateKey(0)),
          e.note || null,
        ],
      );
    }

    // 6. Sync Notifications & Activities
    for (const n of notifications.slice(0, 50)) {
      if (!n?.id || !n?.title) continue;
      await conn.query(
        `INSERT INTO notifications (id, title, body, time_label, is_read, type, booking_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE is_read = GREATEST(is_read, VALUES(is_read))`,
        [
          String(n.id),
          String(n.title),
          String(n.body || ''),
          String(n.time || 'Just now'),
          n.read ? 1 : 0,
          String(n.type || 'booking'),
          n.bookingId || null,
        ],
      );
    }
    for (const a of activities.slice(0, 25)) {
      if (!a?.id || !a?.title) continue;
      await conn.query(
        `INSERT IGNORE INTO activities (id, title, detail, time_label, tone)
         VALUES (?, ?, ?, ?, ?)`,
        [
          String(a.id),
          String(a.title),
          String(a.detail || ''),
          String(a.time || 'Just now'),
          String(a.tone || 'primary'),
        ],
      );
    }

    // 7. Sync Admin Profile, Court Settings & Notification Prefs only when device has local edits
    if (hasLocalEdits && payload.adminProfile?.name) {
      const nextName = String(payload.adminProfile.name).trim();
      if (nextName) {
        const nextInitials = computeInitials(nextName);
        const nextPhone = String(payload.adminProfile.phone || '').trim();
        if (normalizePhoneDigits(nextPhone).length >= 10) {
          await conn.query('UPDATE admins SET name = ?, initials = ?, phone = ? WHERE id = ?', [
            nextName,
            nextInitials,
            nextPhone,
            adminId,
          ]);
        } else {
          await conn.query('UPDATE admins SET name = ?, initials = ? WHERE id = ?', [
            nextName,
            nextInitials,
            adminId,
          ]);
        }
      }
    }

    if (hasLocalEdits && (payload.courtSettings || payload.notificationPrefs)) {
      const cs = payload.courtSettings || {};
      const np = payload.notificationPrefs || {};
      const [[curSet]] = await conn.query('SELECT * FROM court_settings WHERE id = 1');
      if (curSet) {
        await conn.query(
          `UPDATE court_settings
           SET court_name = ?, short_name = ?, court_label = ?, opening_time = ?, closing_time = ?,
               slot_duration = ?, price_per_hour = ?, location = ?, upi_id = ?,
               booking_alerts = ?, payment_alerts = ?, cancellation_alerts = ?, daily_report = ?
           WHERE id = 1`,
          [
            cs.courtName || curSet.court_name,
            cs.shortName || curSet.short_name,
            cs.courtLabel || curSet.court_label,
            cs.openingTime || curSet.opening_time,
            cs.closingTime || curSet.closing_time,
            cs.slotDuration || curSet.slot_duration,
            Number(cs.pricePerHour ?? curSet.price_per_hour) || 300,
            cs.location || curSet.location,
            cs.upiId || curSet.upi_id,
            np.bookingAlerts !== undefined ? (np.bookingAlerts ? 1 : 0) : curSet.booking_alerts,
            np.paymentAlerts !== undefined ? (np.paymentAlerts ? 1 : 0) : curSet.payment_alerts,
            np.cancellationAlerts !== undefined
              ? np.cancellationAlerts
                ? 1
                : 0
              : curSet.cancellation_alerts,
            np.dailyReport !== undefined ? (np.dailyReport ? 1 : 0) : curSet.daily_report,
          ],
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const fresh = await getBootstrapData(adminId);
  return { synced: true, ...fresh };
}

module.exports = { syncFromDevice };
