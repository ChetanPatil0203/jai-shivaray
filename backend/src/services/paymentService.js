const { pool } = require('../config/db');
const { makeId, mapBooking, normalizePhoneDigits, toDateKey } = require('../db/mappers');
const AppError = require('../utils/AppError');

async function listPaymentsWithSummary() {
  const [rows] = await pool.query('SELECT * FROM bookings ORDER BY created_at DESC, id DESC');
  const payments = rows.map(mapBooking);
  const todayKey = toDateKey(0);

  const active = payments.filter((b) => b.status !== 'Cancelled');
  const todayCollected = active
    .filter((b) => b.date === todayKey && b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);
  const pendingTotal = active
    .filter((b) => b.payment === 'Unpaid')
    .reduce((s, b) => s + b.amount, 0);
  const cashTotal = active
    .filter((b) => b.payment === 'Paid' && b.method === 'Cash')
    .reduce((s, b) => s + b.amount, 0);
  const qrTotal = active
    .filter((b) => b.payment === 'Paid' && b.method === 'Online / QR')
    .reduce((s, b) => s + b.amount, 0);

  return {
    payments,
    summary: { todayCollected, pendingTotal, cashTotal, qrTotal },
  };
}

async function updatePaymentManual(bookingId, { payment, method = 'Cash', amount, note }) {
  if (!['Paid', 'Unpaid'].includes(payment)) {
    throw new AppError(400, 'Payment status must be Paid or Unpaid.');
  }
  if (!['Cash', 'Online / QR'].includes(method)) {
    throw new AppError(400, 'Method must be Cash or Online / QR.');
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
    const wasPaid = target.payment_status === 'Paid';
    const nowPaid = payment === 'Paid';
    const nextAmount =
      amount !== undefined
        ? Math.max(0, Number(amount) || Number(target.amount))
        : Number(target.amount);
    const prevPaidAmt = wasPaid ? Number(target.amount) : 0;
    const nextPaidAmt = nowPaid ? nextAmount : 0;
    const delta = nextPaidAmt - prevPaidAmt;
    const nextNote = note !== undefined ? String(note) : target.payment_note;

    await conn.query(
      `UPDATE bookings
       SET payment_status = ?, payment_method = ?, amount = ?, payment_note = ?, paid_at_label = ?
       WHERE id = ?`,
      [payment, method, nextAmount, nextNote || null, nowPaid ? 'Just now' : null, target.id],
    );

    if (delta !== 0) {
      if (target.customer_id) {
        await conn.query(
          'UPDATE customers SET total_spent = GREATEST(0, total_spent + ?) WHERE id = ?',
          [delta, target.customer_id],
        );
      } else {
        const digits = normalizePhoneDigits(target.phone);
        const [custs] = await conn.query('SELECT id, phone FROM customers');
        const match = custs.find((c) => normalizePhoneDigits(c.phone) === digits);
        if (match) {
          await conn.query(
            'UPDATE customers SET total_spent = GREATEST(0, total_spent + ?) WHERE id = ?',
            [delta, match.id],
          );
        }
      }
    }

    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        nowPaid ? `${method} payment collected` : 'Payment marked unpaid',
        `₹${nextAmount} · ${target.customer_name} (${target.id})`,
        'Just now',
        nowPaid ? 'success' : 'warning',
      ],
    );

    const [[settingsRow]] = await conn.query('SELECT payment_alerts FROM court_settings WHERE id = 1');
    if (settingsRow?.payment_alerts) {
      await conn.query(
        'INSERT INTO notifications (id, title, body, time_label, is_read, type, booking_id) VALUES (?, ?, ?, ?, 0, ?, ?)',
        [
          makeId('N'),
          nowPaid ? 'Payment updated to Paid' : 'Payment marked Unpaid',
          `₹${nextAmount} (${method}) for ${target.customer_name} (${target.id}).`,
          'Just now',
          'payment',
          target.id,
        ],
      );
    }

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
  listPaymentsWithSummary,
  updatePaymentManual,
};
