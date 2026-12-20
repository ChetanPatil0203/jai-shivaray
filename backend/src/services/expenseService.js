const { pool } = require('../config/db');
const { makeId, mapExpense, normalizeDateKey, toDateKey } = require('../db/mappers');
const AppError = require('../utils/AppError');

async function listExpenses() {
  const [rows] = await pool.query('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC');
  return { expenses: rows.map(mapExpense) };
}

async function createExpense({ title, category = 'Other', amount, date, note = '' }) {
  const cleanTitle = String(title || '').trim();
  const parsedAmount = Number(amount);
  if (!cleanTitle || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
    throw new AppError(400, 'Expense title and a valid positive amount are required.');
  }

  const expenseDate = normalizeDateKey(date || toDateKey(0));
  const cleanCategory = String(category || 'Other').trim() || 'Other';
  const newId = makeId('EXP');

  await pool.query(
    'INSERT INTO expenses (id, title, category, amount, expense_date, note) VALUES (?, ?, ?, ?, ?, ?)',
    [newId, cleanTitle, cleanCategory, Math.round(parsedAmount), expenseDate, String(note || '').trim() || null],
  );

  await pool.query(
    'INSERT INTO activities (id, title, detail, time_label, tone) VALUES (?, ?, ?, ?, ?)',
    [makeId('A'), 'Expense logged', `${cleanTitle} · ₹${Math.round(parsedAmount)}`, 'Just now', 'warning'],
  );

  const [rows] = await pool.query('SELECT * FROM expenses WHERE id = ?', [newId]);
  return { expense: mapExpense(rows[0]) };
}

async function deleteExpense(id) {
  await pool.query('DELETE FROM expenses WHERE id = ?', [id]);
  return { deleted: true };
}

module.exports = {
  listExpenses,
  createExpense,
  deleteExpense,
};
