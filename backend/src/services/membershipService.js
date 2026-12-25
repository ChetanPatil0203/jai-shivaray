const { pool } = require('../config/db');
const {
  doTimeSlotsOverlap,
  makeId,
  mapMembership,
  normalizeDateKey,
  normalizePhoneDigits,
  toDateKey,
} = require('../db/mappers');
const AppError = require('../utils/AppError');

function addDaysToDateKey(dateKey, days) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toDateKey(0, dt);
}

async function listMemberships() {
  const [rows] = await pool.query('SELECT * FROM memberships ORDER BY end_date ASC, created_at DESC');
  return { memberships: rows.map(mapMembership) };
}

async function createMembership({
  customer,
  phone,
  timeSlot,
  planName = 'Monthly Pass',
  monthlyFee = 2500,
  startDate,
  endDate,
  durationDays = 30,
  payment = 'Paid',
  method = 'Online / QR',
}) {
  const cleanName = String(customer || '').trim();
  const cleanPhone = String(phone || '').trim();
  const digits = normalizePhoneDigits(cleanPhone);

  if (!cleanName || digits.length < 10 || !timeSlot) {
    throw new AppError(400, 'Player name, 10-digit mobile number, and slot time are required.');
  }

  const startKey = normalizeDateKey(startDate || toDateKey(0));
  const endKey = endDate
    ? normalizeDateKey(endDate)
    : addDaysToDateKey(startKey, Math.max(1, Number(durationDays || 30)));
  if (endKey < startKey) {
    throw new AppError(400, 'Pass end date must be on or after the start date.');
  }
  const fee = Math.max(0, Number(monthlyFee || 2500));

  const [existingPasses] = await pool.query(
    "SELECT id, customer_name, time_slot, start_date, end_date FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ?",
    [endKey, startKey],
  );
  const passConflict = existingPasses.find((m) => doTimeSlotsOverlap(m.time_slot, timeSlot));
  if (passConflict) {
    throw new AppError(
      409,
      `${timeSlot} already has an active Monthly Pass (${passConflict.customer_name}: ${passConflict.start_date} to ${passConflict.end_date}).`,
    );
  }

  const [activeBookings] = await pool.query(
    "SELECT id, booking_date, time_slot FROM bookings WHERE status <> 'Cancelled' AND booking_date >= ? AND booking_date <= ?",
    [startKey, endKey],
  );
  const bookingConflict = activeBookings.find((b) => doTimeSlotsOverlap(b.time_slot, timeSlot));
  if (bookingConflict) {
    throw new AppError(
      409,
      `Existing booking ${bookingConflict.id} already occupies ${timeSlot} on ${bookingConflict.booking_date}. Choose another start date or time slot.`,
    );
  }

  const [allCustomers] = await pool.query('SELECT * FROM customers');
  const custMatch = allCustomers.find((c) => normalizePhoneDigits(c.phone) === digits);

  const [memIds] = await pool.query('SELECT id FROM memberships');
  let maxNum = 102;
  for (const r of memIds) {
    const n = Number(String(r.id).replace(/\D/g, ''));
    if (!Number.isNaN(n) && n > maxNum) maxNum = n;
  }
  const newId = `MEM-${maxNum + 1}`;

  await pool.query(
    `INSERT INTO memberships
      (id, customer_id, customer_name, phone, time_slot, plan_name, monthly_fee, start_date, end_date, status, payment_status, payment_method)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?)`,
    [
      newId,
      custMatch?.id || null,
      cleanName,
      cleanPhone,
      timeSlot,
      String(planName || 'Monthly Pass').trim(),
      fee,
      startKey,
      endKey,
      payment === 'Unpaid' ? 'Unpaid' : 'Paid',
      method === 'Cash' ? 'Cash' : 'Online / QR',
    ],
  );

  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Monthly pass added', `${cleanName} · ${timeSlot} (₹${fee})`, 'Just now', 'success'],
  );

  const [rows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [newId]);
  return { membership: mapMembership(rows[0]) };
}

async function renewMembership(id, { durationDays = 30, payment = 'Paid', method = 'Online / QR' } = {}) {
  const [rows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Membership not found.');
  }
  const current = rows[0];
  const todayKey = toDateKey(0);
  const baseDate = current.end_date >= todayKey ? current.end_date : todayKey;
  const nextEnd = addDaysToDateKey(baseDate, Math.max(1, Number(durationDays || 30)));

  await pool.query(
    "UPDATE memberships SET end_date = ?, status = 'Active', payment_status = ?, payment_method = ? WHERE id = ?",
    [nextEnd, payment === 'Unpaid' ? 'Unpaid' : 'Paid', method === 'Cash' ? 'Cash' : 'Online / QR', id],
  );

  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Membership renewed', `${current.customer_name} · Valid till ${nextEnd}`, 'Just now', 'success'],
  );

  const [updated] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
  return { membership: mapMembership(updated[0]) };
}

async function updateMembershipStatus(id, { status, payment, method }) {
  const [rows] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Membership not found.');
  }
  const current = rows[0];
  const nextStatus = ['Active', 'Paused', 'Expired'].includes(status) ? status : current.status;
  const nextPayment = ['Paid', 'Unpaid'].includes(payment) ? payment : current.payment_status;
  const nextMethod = ['Cash', 'Online / QR'].includes(method) ? method : current.payment_method;

  await pool.query(
    'UPDATE memberships SET status = ?, payment_status = ?, payment_method = ? WHERE id = ?',
    [nextStatus, nextPayment, nextMethod, id],
  );
  const [updated] = await pool.query('SELECT * FROM memberships WHERE id = ?', [id]);
  return { membership: mapMembership(updated[0]) };
}

async function deleteMembership(id) {
  await pool.query('DELETE FROM memberships WHERE id = ?', [id]);
  return { deleted: true };
}

module.exports = {
  listMemberships,
  createMembership,
  renewMembership,
  updateMembershipStatus,
  deleteMembership,
};
