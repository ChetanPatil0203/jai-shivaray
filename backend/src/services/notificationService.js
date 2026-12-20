const { pool } = require('../config/db');
const { mapNotification } = require('../db/mappers');

async function listNotifications() {
  const [rows] = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC, id DESC');
  return { notifications: rows.map(mapNotification) };
}

async function markRead(id) {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
  return { updated: true };
}

async function markAllRead() {
  await pool.query('UPDATE notifications SET is_read = 1');
  return { updated: true };
}

module.exports = {
  listNotifications,
  markRead,
  markAllRead,
};
