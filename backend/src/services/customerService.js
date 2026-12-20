const { pool } = require('../config/db');
const { mapBooking, mapCustomer, normalizePhoneDigits } = require('../db/mappers');
const AppError = require('../utils/AppError');

async function listCustomers() {
  const [rows] = await pool.query(
    'SELECT * FROM customers ORDER BY bookings_count DESC, created_at DESC',
  );
  return { customers: rows.map(mapCustomer) };
}

async function getCustomerDetails(id) {
  const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
  if (!rows.length) {
    throw new AppError(404, 'Customer not found.');
  }

  const customer = mapCustomer(rows[0]);
  const [bookingRows] = await pool.query('SELECT * FROM bookings ORDER BY created_at DESC');
  const digits = normalizePhoneDigits(customer.phone);
  const history = bookingRows
    .filter((b) => normalizePhoneDigits(b.phone) === digits)
    .map(mapBooking);

  return { customer, history };
}

module.exports = {
  listCustomers,
  getCustomerDetails,
};
