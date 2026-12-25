const { pool } = require('../config/db');
const {
  doTimeSlotsOverlap,
  formatHourRange,
  getCoveredSlotTimes,
  makeId,
  mapBooking,
  normalizeDateKey,
  normalizePhoneDigits,
  parseTimeRangeHours,
} = require('../db/mappers');
const AppError = require('../utils/AppError');

async function listBookings({ status, date, source, q } = {}) {
  const conditions = [];
  const params = [];

  if (status && status !== 'All') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (date && date !== 'All Dates') {
    conditions.push('booking_date = ?');
    params.push(normalizeDateKey(date));
  }
  if (source && source !== 'All') {
    conditions.push('source = ?');
    params.push(source);
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(customer_name LIKE ? OR id LIKE ? OR phone LIKE ? OR time_slot LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT * FROM bookings ${whereClause} ORDER BY created_at DESC, id DESC`,
    params,
  );
  return { bookings: rows.map(mapBooking) };
}

async function getBookingById(id) {
  const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Booking not found.');
  }
  return { booking: mapBooking(rows[0]) };
}

async function createBatchBookings({
  customer,
  phone,
  date,
  dates,
  time,
  durationHours,
  source = 'WhatsApp',
  payment = 'Unpaid',
  method = 'Cash',
  amount,
  courtFee,
  addons = [],
}) {
  const cleanName = String(customer || '').trim();
  const cleanPhone = String(phone || '').trim();
  const digits = normalizePhoneDigits(cleanPhone);

  if (!cleanName || digits.length < 10 || !time) {
    throw new AppError(400, 'Customer name, 10-digit mobile, and time slot are required.');
  }

  const parsedRange = parseTimeRangeHours(time);
  const requestedDuration = Math.max(
    1,
    Math.min(6, Number(durationHours || parsedRange?.durationHours || 1) || 1),
  );
  const canonicalTime = parsedRange
    ? formatHourRange(parsedRange.startHour, requestedDuration)
    : String(time).trim();
  const coveredTimes = getCoveredSlotTimes(canonicalTime, requestedDuration);
  if (parsedRange && coveredTimes.length < requestedDuration) {
    throw new AppError(400, 'Selected duration extends past court closing time (11:00 PM).');
  }

  const targetDates = (Array.isArray(dates) && dates.length ? dates : [date || 'Today']).map(normalizeDateKey);
  const cleanAddons = Array.isArray(addons)
    ? addons
        .filter((a) => Number(a?.qty || 0) > 0)
        .map((a) => ({
          key: String(a.key || a.name || 'addon'),
          name: String(a.name || 'Court Add-on'),
          qty: Math.max(1, Number(a.qty || 1)),
          price: Math.max(0, Number(a.price || 0)),
        }))
    : [];
  const addonsTotal = cleanAddons.reduce((sum, a) => sum + a.qty * a.price, 0);

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[settingsRow]] = await conn.query(
      'SELECT price_per_hour, booking_alerts FROM court_settings WHERE id = 1',
    );
    const baseFee = Number(
      courtFee ?? amount ?? Number(settingsRow?.price_per_hour ?? 300) * requestedDuration,
    );
    const unitAmount = baseFee + addonsTotal;
    const isPaid = payment === 'Paid';

    const [idRows] = await conn.query('SELECT id FROM bookings');
    let maxNum = 1052;
    for (const r of idRows) {
      const n = Number(String(r.id).replace(/\D/g, ''));
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }

    const [allCustomers] = await conn.query('SELECT * FROM customers');
    const custRow = allCustomers.find((c) => normalizePhoneDigits(c.phone) === digits);
    let customerId = custRow?.id;

    const createdBookings = [];
    const skippedDates = [];

    for (const dateKey of targetDates) {
      const [existingActiveRows] = await conn.query(
        "SELECT id, time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled'",
        [dateKey],
      );
      if (existingActiveRows.some((b) => doTimeSlotsOverlap(b.time_slot, canonicalTime))) {
        skippedDates.push({ date: dateKey, reason: 'Already booked' });
        continue;
      }

      const [blockedRows] = await conn.query(
        'SELECT id, time_slot FROM blocked_slots WHERE slot_date = ?',
        [dateKey],
      );
      const checkSlots = coveredTimes.length ? coveredTimes : [canonicalTime];
      if (blockedRows.some((b) => checkSlots.includes(b.time_slot))) {
        skippedDates.push({ date: dateKey, reason: 'Slot blocked' });
        continue;
      }

      const [membershipRows] = await conn.query(
        "SELECT id, time_slot FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ?",
        [dateKey, dateKey],
      );
      if (membershipRows.some((m) => doTimeSlotsOverlap(m.time_slot, canonicalTime))) {
        skippedDates.push({ date: dateKey, reason: 'Monthly pass reserved' });
        continue;
      }

      maxNum += 1;
      createdBookings.push({ id: `JSK-${maxNum}`, date: dateKey });
    }

    if (createdBookings.length === 0) {
      await conn.rollback();
      const firstReason = skippedDates[0]?.reason || 'Unavailable';
      throw new AppError(
        409,
        targetDates.length === 1
          ? firstReason === 'Slot blocked'
            ? 'One or more hours in this slot are currently blocked. Unblock them first to book.'
            : firstReason === 'Monthly pass reserved'
              ? 'This slot is reserved for an active Monthly Pass member on this date.'
              : 'Selected slot overlaps with an existing active booking.'
          : 'All selected dates for this time slot are already booked or blocked.',
        { skippedDates },
      );
    }

    if (!customerId) {
      let maxCust = 208;
      for (const c of allCustomers) {
        const n = Number(String(c.id).replace(/\D/g, ''));
        if (!Number.isNaN(n) && n > maxCust) maxCust = n;
      }
      customerId = `C-${maxCust + 1}`;
      await conn.query(
        `INSERT INTO customers (id, name, phone, bookings_count, total_spent, last_visit, favorite_slot, tier)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          customerId,
          cleanName,
          cleanPhone,
          createdBookings.length,
          isPaid ? unitAmount * createdBookings.length : 0,
          createdBookings[0].date,
          canonicalTime,
          createdBookings.length >= 5 ? 'Regular' : 'New',
        ],
      );
    } else {
      await conn.query(
        `UPDATE customers
         SET bookings_count = bookings_count + ?, total_spent = total_spent + ?, last_visit = ?
         WHERE id = ?`,
        [
          createdBookings.length,
          isPaid ? unitAmount * createdBookings.length : 0,
          createdBookings[0].date,
          customerId,
        ],
      );
    }

    const addonsJson = cleanAddons.length ? JSON.stringify(cleanAddons) : null;
    for (const item of createdBookings) {
      await conn.query(
        `INSERT INTO bookings
          (id, customer_id, customer_name, phone, booking_date, time_slot, court, status, source, court_fee, addons_json, addons_total, amount, payment_status, payment_method, created_label, paid_at_label)
         VALUES (?, ?, ?, ?, ?, ?, 'Court 1', 'Confirmed', ?, ?, ?, ?, ?, ?, ?, 'Just now', ?)`,
        [
          item.id,
          customerId,
          cleanName,
          cleanPhone,
          item.date,
          canonicalTime,
          source,
          baseFee,
          addonsJson,
          addonsTotal,
          unitAmount,
          isPaid ? 'Paid' : 'Unpaid',
          method,
          isPaid ? 'Just now' : null,
        ],
      );
    }

    const isBatch = createdBookings.length > 1;
    const firstId = createdBookings[0].id;
    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        isBatch
          ? `Batch ${source.toLowerCase()} booking (${createdBookings.length} days)`
          : `New ${source.toLowerCase()} booking`,
        isBatch
          ? `${cleanName} · ${canonicalTime} × ${createdBookings.length} days`
          : `${cleanName} · ${createdBookings[0].date}, ${canonicalTime}`,
        'Just now',
        'primary',
      ],
    );

    if (settingsRow?.booking_alerts) {
      await conn.query(
        'INSERT INTO notifications (id, title, body, time_label, is_read, type, booking_id) VALUES (?, ?, ?, ?, 0, ?, ?)',
        [
          makeId('N'),
          isBatch ? `Batch booking (${createdBookings.length} days)` : `New ${source} booking`,
          isBatch
            ? `${cleanName} booked ${canonicalTime} for ${createdBookings.length} days (₹${unitAmount * createdBookings.length}).`
            : `${cleanName} booked Court 1 for ${createdBookings[0].date}, ${canonicalTime} (₹${unitAmount}).`,
          'Just now',
          'booking',
          firstId,
        ],
      );
    }

    const ids = createdBookings.map((b) => b.id);
    const [insertedRows] = await conn.query(
      'SELECT * FROM bookings WHERE id IN (?) ORDER BY id DESC',
      [ids],
    );
    await conn.commit();

    const mapped = insertedRows.map(mapBooking);
    return {
      booking: mapped[0],
      createdBookings: mapped,
      skippedDates,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function confirmBooking(id) {
  const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Booking not found.');
  }
  const target = rows[0];
  if (target.status === 'Confirmed') {
    return { booking: mapBooking(target) };
  }

  await pool.query("UPDATE bookings SET status = 'Confirmed' WHERE id = ?", [target.id]);
  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Booking confirmed', `${target.customer_name} · ${target.id}`, 'Just now', 'success'],
  );

  const [[settingsRow]] = await pool.query('SELECT booking_alerts FROM court_settings WHERE id = 1');
  if (settingsRow?.booking_alerts) {
    await pool.query(
      'INSERT INTO notifications (id, title, body, time_label, is_read, type, booking_id) VALUES (?, ?, ?, ?, 0, ?, ?)',
      [
        makeId('N'),
        'Booking confirmed',
        `${target.id} (${target.customer_name} · ${target.time_slot}) is now Confirmed.`,
        'Just now',
        'booking',
        target.id,
      ],
    );
  }

  const [updated] = await pool.query('SELECT * FROM bookings WHERE id = ?', [target.id]);
  return { booking: mapBooking(updated[0]) };
}

async function cancelBooking(id) {
  const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Booking not found.');
  }
  const target = rows[0];
  if (target.status === 'Cancelled') {
    return { booking: mapBooking(target) };
  }

  await pool.query("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", [target.id]);
  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Booking cancelled', `${target.customer_name} · ${target.id}`, 'Just now', 'danger'],
  );

  const [[settingsRow]] = await pool.query('SELECT cancellation_alerts FROM court_settings WHERE id = 1');
  if (settingsRow?.cancellation_alerts) {
    await pool.query(
      'INSERT INTO notifications (id, title, body, time_label, is_read, type, booking_id) VALUES (?, ?, ?, ?, 0, ?, ?)',
      [
        makeId('N'),
        'Booking cancelled',
        `${target.id} (${target.customer_name} · ${target.time_slot}) was cancelled. Slot is now open.`,
        'Just now',
        'cancellation',
        target.id,
      ],
    );
  }

  const [updated] = await pool.query('SELECT * FROM bookings WHERE id = ?', [target.id]);
  return { booking: mapBooking(updated[0]) };
}

async function updateBookingAddons(id, addons = []) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [id]);
    if (!rows.length) {
      await conn.rollback();
      throw new AppError(404, 'Booking not found.');
    }
    const target = rows[0];
    const cleanAddons = Array.isArray(addons)
      ? addons
          .filter((a) => Number(a?.qty || 0) > 0)
          .map((a) => ({
            key: String(a.key || a.name || 'addon'),
            name: String(a.name || 'Court Add-on'),
            qty: Math.max(1, Number(a.qty || 1)),
            price: Math.max(0, Number(a.price || 0)),
          }))
      : [];
    const addonsTotal = cleanAddons.reduce((s, a) => s + a.qty * a.price, 0);
    const courtFee = Number(target.court_fee ?? Math.max(0, Number(target.amount) - Number(target.addons_total || 0)));
    const nextAmount = courtFee + addonsTotal;
    const prevPaidAmt = target.payment_status === 'Paid' ? Number(target.amount) : 0;
    const nextPaidAmt = target.payment_status === 'Paid' ? nextAmount : 0;
    const delta = nextPaidAmt - prevPaidAmt;

    await conn.query(
      'UPDATE bookings SET addons_json = ?, addons_total = ?, amount = ? WHERE id = ?',
      [cleanAddons.length ? JSON.stringify(cleanAddons) : null, addonsTotal, nextAmount, target.id],
    );

    if (delta !== 0 && target.customer_id) {
      await conn.query(
        'UPDATE customers SET total_spent = GREATEST(0, total_spent + ?) WHERE id = ?',
        [delta, target.customer_id],
      );
    }

    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        'Add-ons updated',
        `${target.customer_name} (${target.id}) · Add-ons ₹${addonsTotal} · Total ₹${nextAmount}`,
        'Just now',
        'primary',
      ],
    );

    const [updated] = await conn.query('SELECT * FROM bookings WHERE id = ?', [target.id]);
    await conn.commit();
    return { booking: mapBooking(updated[0]) };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  listBookings,
  getBookingById,
  createBatchBookings,
  confirmBooking,
  cancelBooking,
  updateBookingAddons,
};
