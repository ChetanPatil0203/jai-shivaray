const { pool } = require('../config/db');
const {
  BASE_TIME_SLOTS,
  doTimeSlotsOverlap,
  makeId,
  mapBooking,
  mapMembership,
  normalizeDateKey,
} = require('../db/mappers');
const AppError = require('../utils/AppError');

async function getSlotsForDate(dateInput = 'Today') {
  const dateKey = normalizeDateKey(dateInput);
  const [bookingRows] = await pool.query(
    "SELECT * FROM bookings WHERE booking_date = ? AND status <> 'Cancelled'",
    [dateKey],
  );
  const [blockedRows] = await pool.query(
    'SELECT * FROM blocked_slots WHERE slot_date = ?',
    [dateKey],
  );
  const [membershipRows] = await pool.query(
    "SELECT * FROM memberships WHERE status = 'Active' AND start_date <= ? AND end_date >= ?",
    [dateKey, dateKey],
  );

  const blockMap = {};
  for (const r of blockedRows) blockMap[r.time_slot] = r.reason;

  const slots = BASE_TIME_SLOTS.map((base) => {
    const bookingRow = bookingRows.find((b) => doTimeSlotsOverlap(b.time_slot, base.time));
    const blockReason = blockMap[base.time] || '';
    const membershipRow = membershipRows.find((m) => doTimeSlotsOverlap(m.time_slot, base.time));
    let status = 'Available';
    let effectiveBlockReason = blockReason;
    if (bookingRow) {
      status = 'Booked';
    } else if (blockReason) {
      status = 'Blocked';
    } else if (membershipRow) {
      status = 'Blocked';
      effectiveBlockReason = `Monthly Pass · ${membershipRow.customer_name}`;
    }

    return {
      ...base,
      id: `${dateKey}__${base.time}`,
      date: dateKey,
      court: 'Court 1',
      status,
      booking: bookingRow ? mapBooking(bookingRow) : null,
      membership: !bookingRow && !blockReason && membershipRow ? mapMembership(membershipRow) : null,
      blockReason: effectiveBlockReason,
    };
  });

  return { date: dateKey, slots };
}

async function blockSlot({ date = 'Today', time, reason = 'Court Maintenance' }) {
  const dateKey = normalizeDateKey(date);
  if (!time) {
    throw new AppError(400, 'Time slot is required.');
  }

  const [activeRows] = await pool.query(
    "SELECT id, time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled'",
    [dateKey],
  );
  if (activeRows.some((r) => doTimeSlotsOverlap(r.time_slot, time))) {
    throw new AppError(409, 'Cannot block a slot that already has an active booking.');
  }

  const cleanReason = String(reason || '').trim() || 'Court Maintenance';
  await pool.query(
    `INSERT INTO blocked_slots (slot_date, time_slot, reason)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE reason = VALUES(reason)`,
    [dateKey, time, cleanReason],
  );

  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Slot blocked', `${dateKey} · ${time} (${cleanReason})`, 'Just now', 'warning'],
  );

  return { blocked: true, date: dateKey, time, reason: cleanReason };
}

async function unblockSlot({ date = 'Today', time }) {
  const dateKey = normalizeDateKey(date);
  if (!time) {
    throw new AppError(400, 'Time slot is required.');
  }

  await pool.query('DELETE FROM blocked_slots WHERE slot_date = ? AND time_slot = ?', [dateKey, time]);
  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Slot unblocked', `${dateKey} · ${time} is open for booking`, 'Just now', 'success'],
  );

  return { unblocked: true, date: dateKey, time };
}

async function blockBulkSlots({ date = 'Today', times = [], reason = 'Court Maintenance' }) {
  const dateKey = normalizeDateKey(date);
  const uniqueTimes = [...new Set((Array.isArray(times) ? times : []).filter(Boolean))];
  if (!uniqueTimes.length) {
    throw new AppError(400, 'Select at least one time slot.');
  }

  const cleanReason = String(reason || '').trim() || 'Court Maintenance';
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [activeRows] = await conn.query(
      "SELECT time_slot FROM bookings WHERE booking_date = ? AND status <> 'Cancelled'",
      [dateKey],
    );

    const toBlock = [];
    const skipped = [];
    for (const t of uniqueTimes) {
      if (activeRows.some((r) => doTimeSlotsOverlap(r.time_slot, t))) skipped.push(t);
      else toBlock.push(t);
    }

    if (!toBlock.length) {
      await conn.rollback();
      throw new AppError(409, 'All selected slots already have active bookings.');
    }

    for (const t of toBlock) {
      await conn.query(
        `INSERT INTO blocked_slots (slot_date, time_slot, reason)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE reason = VALUES(reason)`,
        [dateKey, t, cleanReason],
      );
    }

    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        toBlock.length > 1 ? `Bulk blocked ${toBlock.length} slots` : 'Slot blocked',
        `${dateKey} · ${toBlock.length > 1 ? `${toBlock.length} slots` : toBlock[0]} (${cleanReason})`,
        'Just now',
        'warning',
      ],
    );

    await conn.commit();
    return { blocked: toBlock, skipped, date: dateKey, reason: cleanReason };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function unblockBulkSlots({ date = 'Today', times = [] }) {
  const dateKey = normalizeDateKey(date);
  const uniqueTimes = [...new Set((Array.isArray(times) ? times : []).filter(Boolean))];
  if (!uniqueTimes.length) {
    throw new AppError(400, 'Select at least one blocked slot.');
  }

  await pool.query(
    'DELETE FROM blocked_slots WHERE slot_date = ? AND time_slot IN (?)',
    [dateKey, uniqueTimes],
  );
  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [
      makeId('A'),
      uniqueTimes.length > 1 ? `Unblocked ${uniqueTimes.length} slots` : 'Slot unblocked',
      `${dateKey} · ${uniqueTimes.length > 1 ? `${uniqueTimes.length} slots` : uniqueTimes[0]} open`,
      'Just now',
      'success',
    ],
  );

  return { unblocked: uniqueTimes, date: dateKey };
}

module.exports = {
  getSlotsForDate,
  blockSlot,
  unblockSlot,
  blockBulkSlots,
  unblockBulkSlots,
};
