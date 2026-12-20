const { pool } = require('../config/db');
const {
  buildBlockedMap,
  mapActivity,
  mapAdmin,
  mapBooking,
  mapCustomer,
  mapExpense,
  mapMembership,
  mapNotification,
  mapSettings,
} = require('../db/mappers');

async function getBootstrapData(adminId) {
  const [
    [bookingRows],
    [customerRows],
    [blockedRows],
    [notificationRows],
    [activityRows],
    [adminRows],
    [settingsRows],
    [membershipRows],
    [expenseRows],
  ] = await Promise.all([
    pool.query('SELECT * FROM bookings ORDER BY created_at DESC, id DESC'),
    pool.query('SELECT * FROM customers ORDER BY bookings_count DESC, created_at DESC'),
    pool.query('SELECT * FROM blocked_slots'),
    pool.query('SELECT * FROM notifications ORDER BY created_at DESC, id DESC'),
    pool.query('SELECT * FROM activities ORDER BY created_at DESC, id DESC LIMIT 20'),
    pool.query('SELECT * FROM admins WHERE id = ?', [adminId]),
    pool.query('SELECT * FROM court_settings WHERE id = 1'),
    pool.query('SELECT * FROM memberships ORDER BY end_date ASC, created_at DESC'),
    pool.query('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC'),
  ]);

  const settingsMapped = mapSettings(settingsRows[0]);

  return {
    bookings: bookingRows.map(mapBooking),
    customers: customerRows.map(mapCustomer),
    blockedByDate: buildBlockedMap(blockedRows),
    notifications: notificationRows.map(mapNotification),
    activities: activityRows.map(mapActivity),
    memberships: membershipRows.map(mapMembership),
    expenses: expenseRows.map(mapExpense),
    adminProfile: mapAdmin(adminRows[0]),
    ...settingsMapped,
  };
}

module.exports = { getBootstrapData };
