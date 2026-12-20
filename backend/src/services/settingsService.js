const { pool } = require('../config/db');
const { makeId, mapSettings } = require('../db/mappers');

async function getSettings() {
  const [rows] = await pool.query('SELECT * FROM court_settings WHERE id = 1');
  return mapSettings(rows[0]);
}

async function updateSettings(body = {}) {
  const [rows] = await pool.query('SELECT * FROM court_settings WHERE id = 1');
  const current = rows[0];

  const nextCourtName = String(body.courtName ?? current.court_name).trim() || current.court_name;
  const nextShortName =
    String(body.shortName ?? nextCourtName.split(' ').slice(0, 3).join(' ')).trim() || current.short_name;
  const nextOpening = String(body.openingTime ?? current.opening_time).trim() || current.opening_time;
  const nextClosing = String(body.closingTime ?? current.closing_time).trim() || current.closing_time;
  const nextDuration = String(body.slotDuration ?? current.slot_duration).trim() || current.slot_duration;
  const nextPrice = Number(body.pricePerHour ?? current.price_per_hour) || 300;
  const nextLocation = String(body.location ?? current.location).trim() || current.location;
  const nextUpiId = String(body.upiId ?? current.upi_id ?? 'jaishivaray@upi').trim() || 'jaishivaray@upi';
  const nextLanguage = String(body.language ?? current.language);

  const prefs = body.notificationPrefs || {};
  const bookingAlerts =
    prefs.bookingAlerts !== undefined ? (prefs.bookingAlerts ? 1 : 0) : current.booking_alerts;
  const paymentAlerts =
    prefs.paymentAlerts !== undefined ? (prefs.paymentAlerts ? 1 : 0) : current.payment_alerts;
  const cancellationAlerts =
    prefs.cancellationAlerts !== undefined
      ? (prefs.cancellationAlerts ? 1 : 0)
      : current.cancellation_alerts;
  const dailyReport =
    prefs.dailyReport !== undefined ? (prefs.dailyReport ? 1 : 0) : current.daily_report;

  await pool.query(
    `UPDATE court_settings
     SET court_name = ?, short_name = ?, opening_time = ?, closing_time = ?, slot_duration = ?, price_per_hour = ?, location = ?, upi_id = ?, language = ?, booking_alerts = ?, payment_alerts = ?, cancellation_alerts = ?, daily_report = ?
     WHERE id = 1`,
    [
      nextCourtName,
      nextShortName,
      nextOpening,
      nextClosing,
      nextDuration,
      nextPrice,
      nextLocation,
      nextUpiId,
      nextLanguage,
      bookingAlerts,
      paymentAlerts,
      cancellationAlerts,
      dailyReport,
    ],
  );

  const [updated] = await pool.query('SELECT * FROM court_settings WHERE id = 1');
  return mapSettings(updated[0]);
}

async function resetDemoData() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM bookings');
    await conn.query('DELETE FROM customers');
    await conn.query('DELETE FROM blocked_slots');
    await conn.query('DELETE FROM notifications');
    await conn.query('DELETE FROM activities');
    await conn.query(
      'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
      [
        makeId('A'),
        'Ready for live bookings',
        'Demo data cleared — court started fresh',
        'Just now',
        'success',
      ],
    );
    await conn.commit();
    return { reset: true };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  getSettings,
  updateSettings,
  resetDemoData,
};
