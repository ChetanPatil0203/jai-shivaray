const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const {
  BASE_TIME_SLOTS,
  diffDays,
  doTimeSlotsOverlap,
  makeId,
  mapBooking,
  mapSettings,
  normalizePhoneDigits,
  parseTimeRangeHours,
} = require('../db/mappers');
const { signCustomerToken } = require('../middleware/auth');
const pushService = require('./pushService');
const AppError = require('../utils/AppError');

const JWT_SECRET = process.env.JWT_SECRET || 'jai-shivaray-kelivanam-secret-2025';
const COURT_ADDRESS =
  'Service Road, beside Jain Mandir and behind Gujral Petrol Pump, Dadawadi, Jalgaon';

function getIstNow() {
  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const hourFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
  });
  const dateKey = dateFormatter.format(now);
  const hourRaw = Number(hourFormatter.format(now));
  const hour = Number.isNaN(hourRaw) ? now.getHours() : hourRaw === 24 ? 0 : hourRaw;
  return { dateKey, hour };
}

function normalizeDateParam(input, fallbackDateKey) {
  const raw = String(input || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return fallbackDateKey;
}

function normalizeTenDigitPhone(rawPhone) {
  const digits = normalizePhoneDigits(rawPhone);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function sanitizeCustomerBooking(booking, todayKey, currentHour) {
  const parsed = parseTimeRangeHours(booking.time);
  const endHour = parsed?.endHour ?? 23;
  const startHour = parsed?.startHour ?? 5;

  let category = 'Upcoming';
  if (booking.status === 'Cancelled') {
    category = 'Cancelled';
  } else if (booking.date < todayKey || (booking.date === todayKey && endHour <= currentHour)) {
    category = 'Completed';
  }

  const canCancel =
    booking.status !== 'Cancelled' &&
    (booking.date > todayKey || (booking.date === todayKey && startHour > currentHour));

  return {
    id: booking.id,
    customer: booking.customer,
    phone: booking.phone,
    date: booking.date,
    time: booking.time,
    durationHours: booking.durationHours || 1,
    court: booking.court,
    status: booking.status,
    amount: booking.amount,
    payment: booking.payment,
    method: booking.method,
    paymentLabel: booking.method === 'Online / QR' ? 'UPI QR Payment' : 'Pay at Court',
    paymentStatusLabel:
      booking.payment === 'Paid'
        ? 'Paid & Verified'
        : booking.status === 'Pending'
          ? 'Verification Pending'
          : 'Pending',
    paymentNote: booking.paymentNote || '',
    paymentScreenshot: booking.paymentScreenshot || '',
    hasScreenshot: Boolean(booking.paymentScreenshot),
    category,
    canCancel,
    createdAt: booking.createdAt,
  };
}

async function getPublicInfo() {
  const [settingsRows] = await pool.query('SELECT * FROM court_settings WHERE id = 1');
  const [adminRows] = await pool.query('SELECT phone FROM admins ORDER BY id ASC LIMIT 1');
  const mapped = settingsRows.length ? mapSettings(settingsRows[0]) : null;
  const courtSettings = mapped?.courtSettings || {
    courtName: 'Jai Shivaray Kelivanam Badminton Court',
    shortName: 'Jai Shivaray Kelivanam',
    courtCount: 1,
    courtLabel: 'Court 1 · Wooden Pro Surface',
    openingTime: '5:00 AM',
    closingTime: '11:00 PM',
    slotDuration: '1 Hour',
    pricePerHour: 300,
    location: COURT_ADDRESS,
    upiId: 'Getepay.jjtsblqr1088776@axisbank',
  };

  return {
    courtName: courtSettings.courtName,
    shortName: courtSettings.shortName,
    courtCount: Number(courtSettings.courtCount || 1),
    courtLabel: courtSettings.courtLabel || 'Court 1 · Wooden Pro Surface',
    openingTime: courtSettings.openingTime || '5:00 AM',
    closingTime: courtSettings.closingTime || '11:00 PM',
    slotDuration: courtSettings.slotDuration || '1 Hour',
    pricePerHour: Number(courtSettings.pricePerHour || 300),
    address: COURT_ADDRESS,
    contactPhone: adminRows[0]?.phone || '8956320427',
    upiId:
      courtSettings.upiId && courtSettings.upiId !== 'jaishivaray@upi'
        ? courtSettings.upiId
        : 'Getepay.jjtsblqr1088776@axisbank',
    paymentMode: 'Online UPI QR (Screenshot Required)',
  };
}

async function getPublicSlots(dateInput) {
  const { dateKey: todayKey, hour: currentHour } = getIstNow();
  const dateKey = normalizeDateParam(dateInput, todayKey);
  const isPastDate = dateKey < todayKey;

  const [bookingRows] = await pool.query(
    "SELECT time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled'",
    [dateKey],
  );
  const [blockedRows] = await pool.query(
    'SELECT time_slot, reason FROM blocked_slots WHERE slot_date = ?',
    [dateKey],
  );
  const [membershipRows] = await pool.query(
    "SELECT time_slot, plan_name FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ?",
    [dateKey, dateKey],
  );
  const [[settingsRow]] = await pool.query('SELECT price_per_hour FROM court_settings WHERE id = 1');
  const pricePerHour = Number(settingsRow?.price_per_hour ?? 300);

  const blockMap = {};
  for (const r of blockedRows) {
    blockMap[r.time_slot] = r.reason;
  }

  const slots = BASE_TIME_SLOTS.map((base) => {
    const isBooked = bookingRows.some((b) => doTimeSlotsOverlap(b.time_slot, base.time));
    const blockReason = blockMap[base.time] || '';
    const activeMembership = membershipRows.find((m) => doTimeSlotsOverlap(m.time_slot, base.time));
    const isPastSlot = isPastDate || (dateKey === todayKey && base.hour <= currentHour);

    let status = 'Available';
    let effectiveBlockReason = '';
    if (isBooked) {
      status = 'Booked';
    } else if (blockReason) {
      status = 'Blocked';
      effectiveBlockReason = blockReason || 'Court Reserved';
    } else if (activeMembership) {
      status = 'Blocked';
      effectiveBlockReason = 'Monthly Pass Reserved';
    }

    return {
      index: base.index,
      hour: base.hour,
      time: base.time,
      shortTime: base.shortTime,
      period: base.period,
      status,
      isPast: isPastSlot,
      selectable: status === 'Available' && !isPastSlot,
      blockReason: effectiveBlockReason,
    };
  });

  return {
    date: dateKey,
    todayDate: todayKey,
    currentIstHour: currentHour,
    isPastDate,
    pricePerHour,
    slots,
  };
}

async function createCustomerBooking({
  customer,
  phone,
  authenticatedPhone,
  email,
  date,
  time,
  times,
  paymentScreenshot,
  utrNumber,
}) {
  const cleanName = String(customer || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanScreenshot = String(paymentScreenshot || '').trim();
  const cleanUtr = String(utrNumber || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 40);
  const verifiedDigits = normalizeTenDigitPhone(authenticatedPhone || '');
  if (verifiedDigits.length !== 10) {
    throw new AppError(401, 'Please login with your mobile number before booking a slot.');
  }

  const requestedDigits = normalizeTenDigitPhone(phone || verifiedDigits);
  if (requestedDigits && requestedDigits !== verifiedDigits) {
    throw new AppError(403, 'Booking mobile number must match your logged-in mobile number.');
  }
  const digits = verifiedDigits;

  if (cleanName.length < 2) {
    throw new AppError(400, 'Please enter your full name (minimum 2 characters).');
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError(400, 'Please enter a valid email address or leave it blank.');
  }
  if (!/^data:image\/(png|jpeg|jpg|webp|heic);base64,[A-Za-z0-9+/=]+$/i.test(cleanScreenshot)) {
    throw new AppError(
      400,
      'Please pay via the Court UPI QR code and upload your payment screenshot before confirming.',
    );
  }
  if (cleanScreenshot.length > 2800000) {
    throw new AppError(400, 'Payment screenshot file is too large. Please upload a smaller image.');
  }

  const { dateKey: todayKey, hour: currentHour } = getIstNow();
  const dateKey = normalizeDateParam(date, '');
  if (!dateKey) {
    throw new AppError(400, 'Please select a valid booking date.');
  }
  if (dateKey < todayKey) {
    throw new AppError(400, 'Past dates cannot be booked.');
  }
  if (diffDays(todayKey, dateKey) > 60) {
    throw new AppError(400, 'Bookings are open up to 60 days in advance.');
  }

  const rawTimes = Array.isArray(times) && times.length ? times : time ? [time] : [];
  const uniqueTimes = [...new Set(rawTimes.map((t) => String(t || '').trim()).filter(Boolean))];
  if (!uniqueTimes.length) {
    throw new AppError(400, 'Please select at least one valid 1-hour court slot.');
  }
  if (uniqueTimes.length > 6) {
    throw new AppError(400, 'You can book up to 6 slots in a single order.');
  }

  const matchedSlots = uniqueTimes
    .map((t) => BASE_TIME_SLOTS.find((s) => s.time === t))
    .filter(Boolean)
    .sort((a, b) => a.hour - b.hour);

  if (matchedSlots.length !== uniqueTimes.length) {
    throw new AppError(400, 'One or more selected slots are invalid.');
  }
  if (dateKey === todayKey && matchedSlots.some((s) => s.hour <= currentHour)) {
    throw new AppError(400, 'One or more selected time slots have already passed for today.');
  }

  const method = 'Online / QR';
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [activeRows] = await conn.query(
      "SELECT id, time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled' FOR UPDATE",
      [dateKey],
    );
    const conflictSlot = matchedSlots.find((s) =>
      activeRows.some((b) => doTimeSlotsOverlap(b.time_slot, s.time)),
    );
    if (conflictSlot) {
      await conn.rollback();
      throw new AppError(
        409,
        `Sorry, ${conflictSlot.time} was just booked by another player. Please choose another slot.`,
      );
    }

    const [blockedRows] = await conn.query(
      'SELECT time_slot FROM blocked_slots WHERE slot_date = ? FOR UPDATE',
      [dateKey],
    );
    const blockedSlot = matchedSlots.find((s) =>
      blockedRows.some((b) => b.time_slot === s.time),
    );
    if (blockedSlot) {
      await conn.rollback();
      throw new AppError(
        409,
        `${blockedSlot.time} is blocked by court management. Please choose another slot.`,
      );
    }

    const [membershipRows] = await conn.query(
      "SELECT id, time_slot FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ? FOR UPDATE",
      [dateKey, dateKey],
    );
    const membershipSlot = matchedSlots.find((s) =>
      membershipRows.some((m) => doTimeSlotsOverlap(m.time_slot, s.time)),
    );
    if (membershipSlot) {
      await conn.rollback();
      throw new AppError(
        409,
        `${membershipSlot.time} is reserved for a Monthly Pass holder. Please choose another slot.`,
      );
    }

    const [[settingsRow]] = await conn.query('SELECT price_per_hour FROM court_settings WHERE id = 1');
    const fee = Number(settingsRow?.price_per_hour ?? 300);
    const totalFee = fee * matchedSlots.length;

    const [idRows] = await conn.query('SELECT id FROM bookings FOR UPDATE');
    let maxNum = 1052;
    for (const r of idRows) {
      const n = Number(String(r.id).replace(/\D/g, ''));
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }

    const [allCustomers] = await conn.query('SELECT * FROM customers FOR UPDATE');
    const existingCust = allCustomers.find((c) => normalizeTenDigitPhone(c.phone) === digits);
    let customerId = existingCust?.id;
    const primarySlot = matchedSlots[0];

    if (!customerId) {
      let maxCust = 208;
      for (const c of allCustomers) {
        const n = Number(String(c.id).replace(/\D/g, ''));
        if (!Number.isNaN(n) && n > maxCust) maxCust = n;
      }
      customerId = `C-${maxCust + 1}`;
      await conn.query(
        `INSERT INTO customers (id, name, phone, email, password_hash, bookings_count, total_spent, last_visit, favorite_slot, tier)
         VALUES (?, ?, ?, ?, NULL, ?, 0, ?, ?, 'New')`,
        [customerId, cleanName, digits, cleanEmail || null, matchedSlots.length, dateKey, primarySlot.time],
      );
    } else {
      await conn.query(
        `UPDATE customers
         SET name = ?, email = COALESCE(?, email), bookings_count = bookings_count + ?, last_visit = ?
         WHERE id = ?`,
        [cleanName, cleanEmail || null, matchedSlots.length, dateKey, customerId],
      );
    }

    const noteParts = [
      matchedSlots.length > 1
        ? `${matchedSlots.length} slots (₹${totalFee} total) · UPI QR screenshot uploaded`
        : 'UPI QR screenshot uploaded',
      'Awaiting Admin verification',
    ];
    if (cleanUtr) noteParts.push(`UTR: ${cleanUtr}`);
    if (cleanEmail) noteParts.push(cleanEmail);
    const note = noteParts.join(' · ').slice(0, 250);

    const createdIds = [];
    for (const slotObj of matchedSlots) {
      maxNum += 1;
      const nextId = `JSK-${maxNum}`;
      createdIds.push(nextId);
      await conn.query(
        `INSERT INTO bookings
          (id, customer_id, customer_name, phone, booking_date, time_slot, court, status, source, court_fee, addons_json, addons_total, amount, payment_status, payment_method, payment_note, payment_screenshot, created_label, paid_at_label)
         VALUES (?, ?, ?, ?, ?, ?, 'Court 1', 'Pending', 'Manual', ?, NULL, 0, ?, 'Unpaid', ?, ?, ?, 'Just now', NULL)`,
        [nextId, customerId, cleanName, digits, dateKey, slotObj.time, fee, fee, method, note, cleanScreenshot],
      );
    }

    const slotTimesSummary = matchedSlots.map((s) => s.time).join(', ');
    const { startTime } = pushService.splitTimeRange(matchedSlots[0].time);
    const { endTime } = pushService.splitTimeRange(matchedSlots[matchedSlots.length - 1].time);
    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        'New website booking',
        `${cleanName} · ${dateKey}, ${slotTimesSummary} (₹${totalFee})`,
        'Just now',
        'warning',
      ],
    );

    await conn.query(
      `INSERT INTO notifications
        (id, title, body, time_label, is_read, type, notification_type, booking_id, customer_name, booking_date, start_time, end_time)
       VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
      [
        makeId('N'),
        '🏸 New Booking Received!',
        `Customer: ${cleanName}\nDate: ${dateKey}\nTime: ${startTime} - ${endTime}\nCourt: Jai Shivaray Kelivanam\nFee: ₹${totalFee}`,
        'Just now',
        'booking',
        'NEW_BOOKING',
        createdIds[0],
        cleanName,
        dateKey,
        startTime,
        endTime,
      ],
    );

    const [insertedRows] = await conn.query(
      'SELECT * FROM bookings WHERE id IN (?) ORDER BY id ASC',
      [createdIds],
    );
    await conn.commit();

    // Trigger FCM push only after MySQL booking transaction commits cleanly
    try {
      await Promise.race([
        pushService.sendNewBookingPush({
          bookingId: createdIds[0],
          customerId,
          customerName: cleanName,
          bookingDate: dateKey,
          startTime,
          endTime,
          amount: totalFee,
        }),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
    } catch (pushErr) {
      console.error('[FCM Booking Push Error]', pushErr?.message || pushErr);
    }

    const sanitizedList = insertedRows.map((row) =>
      sanitizeCustomerBooking(mapBooking(row), todayKey, currentHour),
    );
    return {
      booking: sanitizedList[0],
      bookings: sanitizedList,
      totalAmount: totalFee,
      customerToken: signCustomerToken(digits),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function requestCustomerOtp({ phone }) {
  const digits = normalizeTenDigitPhone(phone);
  if (digits.length !== 10) {
    throw new AppError(400, 'Enter a valid 10-digit mobile number.');
  }

  const otp = String(Math.floor(1000 + Math.random() * 9000));
  const otpHash = await bcrypt.hash(otp, 8);
  const challengeToken = jwt.sign(
    { kind: 'customer_otp', phoneDigits: digits, otpHash },
    JWT_SECRET,
    { expiresIn: '10m' },
  );

  console.log(`[Customer OTP] Mobile ${digits}: ${otp} (valid 10m)`);

  return {
    sent: true,
    phone: digits,
    expiresInMinutes: 10,
    challengeToken,
    smsMode: process.env.SMS_PROVIDER ? 'sms' : 'demo',
    ...(process.env.SMS_PROVIDER ? {} : { devOtp: otp }),
  };
}

async function verifyCustomerOtp({ phone, otp, challengeToken }) {
  const digits = normalizeTenDigitPhone(phone);
  const cleanOtp = String(otp || '').trim();
  if (digits.length !== 10) {
    throw new AppError(400, 'Enter a valid 10-digit mobile number.');
  }
  if (cleanOtp.length !== 4) {
    throw new AppError(400, 'Enter the 4-digit OTP.');
  }
  if (!challengeToken) {
    throw new AppError(400, 'OTP session expired. Please request a new OTP.');
  }

  let payload;
  try {
    payload = jwt.verify(challengeToken, JWT_SECRET);
  } catch {
    throw new AppError(400, 'OTP has expired. Please request a new OTP.');
  }

  if (payload.kind !== 'customer_otp' || payload.phoneDigits !== digits) {
    throw new AppError(400, 'OTP does not match this mobile number.');
  }

  const matches = await bcrypt.compare(cleanOtp, payload.otpHash);
  if (!matches) {
    throw new AppError(400, 'Invalid OTP. Please check and try again.');
  }

  const [custRows] = await pool.query('SELECT name, phone FROM customers');
  const existingCust = custRows.find((c) => normalizeTenDigitPhone(c.phone) === digits);

  return {
    verified: true,
    phone: digits,
    name: existingCust?.name || '',
    token: signCustomerToken(digits),
  };
}

async function registerCustomerWithOtp({ name, phone, otp, challengeToken }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    throw new AppError(400, 'Please enter your full name (minimum 2 characters).');
  }
  const verified = await verifyCustomerOtp({ phone, otp, challengeToken });
  const digits = verified.phone;
  const { dateKey: todayKey } = getIstNow();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [allCustomers] = await conn.query('SELECT * FROM customers FOR UPDATE');
    const existing = allCustomers.find((c) => normalizeTenDigitPhone(c.phone) === digits);

    if (!existing) {
      let maxCust = 208;
      for (const c of allCustomers) {
        const n = Number(String(c.id).replace(/\D/g, ''));
        if (!Number.isNaN(n) && n > maxCust) maxCust = n;
      }
      const customerId = `C-${maxCust + 1}`;
      await conn.query(
        `INSERT INTO customers (id, name, phone, bookings_count, total_spent, last_visit, favorite_slot, tier)
         VALUES (?, ?, ?, 0, 0, ?, '6:00 – 7:00 PM', 'New')`,
        [customerId, cleanName, digits, todayKey],
      );
    } else {
      await conn.query('UPDATE customers SET name = ? WHERE id = ?', [cleanName, existing.id]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return {
    registered: true,
    phone: digits,
    name: cleanName,
    token: verified.token,
  };
}

async function loginCustomerWithPassword({ phone, password }) {
  const digits = normalizeTenDigitPhone(phone);
  const rawPassword = String(password || '');
  if (digits.length !== 10) {
    throw new AppError(400, 'Please enter a valid 10-digit mobile number.');
  }
  if (rawPassword.length < 6) {
    throw new AppError(400, 'Please enter your password (minimum 6 characters).');
  }

  const [custRows] = await pool.query(
    "SELECT id, name, phone, email, password_hash FROM customers WHERE phone = ? OR RIGHT(REPLACE(REPLACE(phone, ' ', ''), '-', ''), 10) = ? LIMIT 1",
    [digits, digits],
  );
  const existing = custRows[0] || null;
  if (!existing) {
    throw new AppError(401, 'No account found with this mobile number. Please create an account.');
  }
  if (!existing.password_hash) {
    throw new AppError(
      401,
      'Password is not set for this mobile number yet. Use Forgot Password or Create Account to set your password.',
    );
  }

  const valid = await bcrypt.compare(rawPassword, existing.password_hash);
  if (!valid) {
    throw new AppError(401, 'Incorrect mobile number or password.');
  }

  return {
    verified: true,
    phone: digits,
    name: existing.name || '',
    email: existing.email || '',
    token: signCustomerToken(digits),
  };
}

async function registerCustomerWithPassword({ name, phone, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  const rawPassword = String(password || '');
  const digits = normalizeTenDigitPhone(phone);

  if (cleanName.length < 2) {
    throw new AppError(400, 'Please enter your full name (minimum 2 characters).');
  }
  if (digits.length !== 10) {
    throw new AppError(400, 'Please enter a valid 10-digit mobile number.');
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError(400, 'Please enter a valid email address or leave it blank.');
  }
  if (rawPassword.length < 6) {
    throw new AppError(400, 'Password must be at least 6 characters long.');
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);
  const { dateKey: todayKey } = getIstNow();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    const [allCustomers] = await conn.query('SELECT * FROM customers FOR UPDATE');
    const existing = allCustomers.find((c) => normalizeTenDigitPhone(c.phone) === digits);

    if (existing && existing.password_hash) {
      await conn.rollback();
      throw new AppError(
        409,
        'An account with this mobile number already exists. Please login with your password.',
      );
    }

    if (!existing) {
      let maxCust = 208;
      for (const c of allCustomers) {
        const n = Number(String(c.id).replace(/\D/g, ''));
        if (!Number.isNaN(n) && n > maxCust) maxCust = n;
      }
      const customerId = `C-${maxCust + 1}`;
      await conn.query(
        `INSERT INTO customers (id, name, phone, email, password_hash, bookings_count, total_spent, last_visit, favorite_slot, tier)
         VALUES (?, ?, ?, ?, ?, 0, 0, ?, '6:00 – 7:00 PM', 'New')`,
        [customerId, cleanName, digits, cleanEmail || null, passwordHash, todayKey],
      );
    } else {
      await conn.query(
        'UPDATE customers SET name = ?, email = COALESCE(?, email), password_hash = ? WHERE id = ?',
        [cleanName, cleanEmail || null, passwordHash, existing.id],
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return {
    registered: true,
    phone: digits,
    name: cleanName,
    email: cleanEmail,
    token: signCustomerToken(digits),
  };
}

async function resetCustomerPassword({ phone, name, newPassword }) {
  const digits = normalizeTenDigitPhone(phone);
  const cleanName = String(name || '').trim().toLowerCase();
  const rawPassword = String(newPassword || '');
  if (digits.length !== 10) {
    throw new AppError(400, 'Please enter a valid 10-digit mobile number.');
  }
  if (cleanName.length < 2) {
    throw new AppError(400, 'Please enter your registered full name to verify your account.');
  }
  if (rawPassword.length < 6) {
    throw new AppError(400, 'New password must be at least 6 characters long.');
  }

  const [custRows] = await pool.query('SELECT id, name, phone, email FROM customers');
  const existing = custRows.find((c) => normalizeTenDigitPhone(c.phone) === digits);
  if (!existing) {
    throw new AppError(404, 'No account found for this mobile number. Please create an account.');
  }
  if (String(existing.name || '').trim().toLowerCase() !== cleanName) {
    throw new AppError(
      403,
      'Full name does not match our records for this mobile number. Please contact the court desk if you need help.',
    );
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);
  await pool.query('UPDATE customers SET password_hash = ? WHERE id = ?', [passwordHash, existing.id]);

  return {
    reset: true,
    phone: digits,
    name: existing.name || '',
    email: existing.email || '',
    token: signCustomerToken(digits),
  };
}

async function getCustomerBookings(phoneDigits) {
  const { dateKey: todayKey, hour: currentHour } = getIstNow();
  const [rows] = await pool.query('SELECT * FROM bookings ORDER BY booking_date DESC, created_at DESC, id DESC');
  const mine = rows
    .filter((r) => normalizeTenDigitPhone(r.phone) === phoneDigits)
    .map((r) => sanitizeCustomerBooking(mapBooking(r), todayKey, currentHour));

  return {
    phone: phoneDigits,
    bookings: mine,
  };
}

async function cancelCustomerBooking(phoneDigits, bookingId) {
  const { dateKey: todayKey, hour: currentHour } = getIstNow();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [bookingId]);
    if (!rows.length) {
      await conn.rollback();
      throw new AppError(404, 'Booking not found.');
    }

    const target = rows[0];
    if (normalizeTenDigitPhone(target.phone) !== phoneDigits) {
      await conn.rollback();
      throw new AppError(403, 'You are not authorized to cancel this booking.');
    }

    if (target.status === 'Cancelled') {
      await conn.rollback();
      return { booking: sanitizeCustomerBooking(mapBooking(target), todayKey, currentHour) };
    }

    const parsed = parseTimeRangeHours(target.time_slot);
    const startHour = parsed?.startHour ?? 5;
    if (target.booking_date < todayKey || (target.booking_date === todayKey && startHour <= currentHour)) {
      await conn.rollback();
      throw new AppError(400, 'Past or ongoing slots cannot be cancelled online.');
    }

    await conn.query("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", [target.id]);
    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        'Website booking cancelled',
        `${target.customer_name} · ${target.id} (${target.booking_date})`,
        'Just now',
        'danger',
      ],
    );

    const [[settingsRow]] = await conn.query(
      'SELECT cancellation_alerts FROM court_settings WHERE id = 1',
    );
    const { startTime: cancelStart, endTime: cancelEnd } = pushService.splitTimeRange(target.time_slot);
    if (settingsRow?.cancellation_alerts) {
      await conn.query(
        `INSERT INTO notifications
          (id, title, body, time_label, is_read, type, notification_type, booking_id, customer_name, booking_date, start_time, end_time)
         VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
        [
          makeId('N'),
          'Booking Cancelled',
          `${target.id} (${target.customer_name} · ${target.booking_date}, ${target.time_slot}) was cancelled from website. Slot is now open.`,
          'Just now',
          'cancellation',
          'BOOKING_CANCELLED',
          target.id,
          target.customer_name,
          target.booking_date,
          cancelStart,
          cancelEnd,
        ],
      );
    }

    const [updatedRows] = await conn.query('SELECT * FROM bookings WHERE id = ?', [target.id]);
    await conn.commit();

    if (settingsRow?.cancellation_alerts) {
      try {
        await Promise.race([
          pushService.sendBookingEventPush({
            eventKey: `BOOKING_CANCELLED:${target.id}`,
            notificationType: 'BOOKING_CANCELLED',
            bookingId: target.id,
            title: 'Booking Cancelled',
            body: `Customer: ${target.customer_name}\nDate: ${target.booking_date}\nTime: ${cancelStart} - ${cancelEnd}\nCourt: Jai Shivaray Kelivanam`,
            data: {
              notification_type: 'BOOKING_CANCELLED',
              booking_id: target.id,
              customer_id: target.customer_id || '',
              booking_date: target.booking_date,
              start_time: cancelStart,
              end_time: cancelEnd,
              route: 'BookingDetails',
            },
          }),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // non-blocking push failure
      }
    }
    return {
      booking: sanitizeCustomerBooking(mapBooking(updatedRows[0]), todayKey, currentHour),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function rescheduleCustomerBooking(phoneDigits, bookingId, { date, time } = {}) {
  const { dateKey: todayKey, hour: currentHour } = getIstNow();
  const nextDateKey = normalizeDateParam(date, '');
  if (!nextDateKey) {
    throw new AppError(400, 'Please select a valid new booking date.');
  }
  if (nextDateKey < todayKey) {
    throw new AppError(400, 'Past dates cannot be selected for rescheduling.');
  }
  if (diffDays(todayKey, nextDateKey) > 60) {
    throw new AppError(400, 'Bookings can only be rescheduled up to 60 days ahead.');
  }

  const matchedSlot = BASE_TIME_SLOTS.find((s) => s.time === String(time || '').trim());
  if (!matchedSlot) {
    throw new AppError(400, 'Please select a valid 1-hour time slot.');
  }
  if (nextDateKey === todayKey && matchedSlot.hour <= currentHour) {
    throw new AppError(400, 'Selected time slot has already passed for today.');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [bookingId]);
    if (!rows.length) {
      await conn.rollback();
      throw new AppError(404, 'Booking not found.');
    }

    const target = rows[0];
    if (normalizeTenDigitPhone(target.phone) !== phoneDigits) {
      await conn.rollback();
      throw new AppError(403, 'You are not authorized to reschedule this booking.');
    }
    if (target.status === 'Cancelled') {
      await conn.rollback();
      throw new AppError(400, 'Cancelled bookings cannot be rescheduled.');
    }

    const oldParsed = parseTimeRangeHours(target.time_slot);
    const oldStartHour = oldParsed?.startHour ?? 5;
    if (
      target.booking_date < todayKey ||
      (target.booking_date === todayKey && oldStartHour <= currentHour)
    ) {
      await conn.rollback();
      throw new AppError(400, 'Past or ongoing bookings cannot be rescheduled.');
    }

    const [activeRows] = await conn.query(
      "SELECT id, time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled' AND id <> ? FOR UPDATE",
      [nextDateKey, target.id],
    );
    if (activeRows.some((b) => doTimeSlotsOverlap(b.time_slot, matchedSlot.time))) {
      await conn.rollback();
      throw new AppError(409, 'Selected new slot is already booked. Please choose another time.');
    }

    const [blockedRows] = await conn.query(
      'SELECT id FROM blocked_slots WHERE slot_date = ? AND time_slot = ? FOR UPDATE',
      [nextDateKey, matchedSlot.time],
    );
    if (blockedRows.length > 0) {
      await conn.rollback();
      throw new AppError(409, 'Selected new slot is blocked by court management.');
    }

    const [membershipRows] = await conn.query(
      "SELECT id, time_slot FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ? FOR UPDATE",
      [nextDateKey, nextDateKey],
    );
    if (membershipRows.some((m) => doTimeSlotsOverlap(m.time_slot, matchedSlot.time))) {
      await conn.rollback();
      throw new AppError(409, 'Selected new slot is reserved for a Monthly Pass holder.');
    }

    await conn.query('UPDATE bookings SET booking_date = ?, time_slot = ? WHERE id = ?', [
      nextDateKey,
      matchedSlot.time,
      target.id,
    ]);

    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        'Website booking rescheduled',
        `${target.customer_name} · ${target.id} moved to ${nextDateKey}, ${matchedSlot.time}`,
        'Just now',
        'primary',
      ],
    );

    const [[settingsRow]] = await conn.query(
      'SELECT booking_alerts FROM court_settings WHERE id = 1',
    );
    const { startTime: reschStart, endTime: reschEnd } = pushService.splitTimeRange(matchedSlot.time);
    if (settingsRow?.booking_alerts) {
      await conn.query(
        `INSERT INTO notifications
          (id, title, body, time_label, is_read, type, notification_type, booking_id, customer_name, booking_date, start_time, end_time)
         VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
        [
          makeId('N'),
          'Booking Rescheduled',
          `${target.id} (${target.customer_name}) rescheduled from ${target.booking_date} ${target.time_slot} to ${nextDateKey} ${matchedSlot.time}.`,
          'Just now',
          'booking',
          'BOOKING_RESCHEDULED',
          target.id,
          target.customer_name,
          nextDateKey,
          reschStart,
          reschEnd,
        ],
      );
    }

    const [updatedRows] = await conn.query('SELECT * FROM bookings WHERE id = ?', [target.id]);
    await conn.commit();

    if (settingsRow?.booking_alerts) {
      try {
        await Promise.race([
          pushService.sendBookingEventPush({
            eventKey: `BOOKING_RESCHEDULED:${target.id}:${nextDateKey}:${matchedSlot.time}`,
            notificationType: 'BOOKING_RESCHEDULED',
            bookingId: target.id,
            title: 'Booking Rescheduled',
            body: `Customer: ${target.customer_name}\nNew Date: ${nextDateKey}\nNew Time: ${reschStart} - ${reschEnd}\nCourt: Jai Shivaray Kelivanam`,
            data: {
              notification_type: 'BOOKING_RESCHEDULED',
              booking_id: target.id,
              customer_id: target.customer_id || '',
              booking_date: nextDateKey,
              start_time: reschStart,
              end_time: reschEnd,
              route: 'BookingDetails',
            },
          }),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // non-blocking push failure
      }
    }
    return {
      booking: sanitizeCustomerBooking(mapBooking(updatedRows[0]), todayKey, currentHour),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  getPublicInfo,
  getPublicSlots,
  createCustomerBooking,
  requestCustomerOtp,
  verifyCustomerOtp,
  registerCustomerWithOtp,
  loginCustomerWithPassword,
  registerCustomerWithPassword,
  resetCustomerPassword,
  getCustomerBookings,
  cancelCustomerBooking,
  rescheduleCustomerBooking,
};
