const { pool } = require('../config/db');
const { mapBooking, mapExpense, toDateKey } = require('../db/mappers');

async function getReportsSummary() {
  const todayKey = toDateKey(0);
  const weekStartKey = toDateKey(-6);
  const monthPrefix = todayKey.slice(0, 7);

  const [[bookingRows], [expenseRows]] = await Promise.all([
    pool.query('SELECT * FROM bookings'),
    pool.query('SELECT * FROM expenses'),
  ]);

  const bookings = bookingRows.map(mapBooking);
  const expenses = expenseRows.map(mapExpense);
  const active = bookings.filter((b) => b.status !== 'Cancelled');

  const todayPaid = active
    .filter((b) => b.date === todayKey && b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);
  const weeklyPaid = active
    .filter((b) => b.date >= weekStartKey && b.date <= todayKey && b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);
  const monthlyPaid = active
    .filter((b) => String(b.date).startsWith(monthPrefix) && b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);

  const cashTotal = active
    .filter((b) => b.payment === 'Paid' && b.method === 'Cash')
    .reduce((s, b) => s + b.amount, 0);
  const onlineTotal = active
    .filter((b) => b.payment === 'Paid' && b.method === 'Online / QR')
    .reduce((s, b) => s + b.amount, 0);
  const pendingTotal = active
    .filter((b) => b.payment === 'Unpaid')
    .reduce((s, b) => s + b.amount, 0);

  const paidTotal = active
    .filter((b) => b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const monthlyExpenses = expenses
    .filter((e) => String(e.date).startsWith(monthPrefix))
    .reduce((s, e) => s + e.amount, 0);

  return {
    dailyRevenue: todayPaid,
    weeklyRevenue: weeklyPaid,
    monthlyRevenue: monthlyPaid,
    totalPaidRevenue: paidTotal,
    cashTotal,
    onlineTotal,
    pendingTotal,
    totalExpenses,
    monthlyExpenses,
    netProfit: monthlyPaid - monthlyExpenses,
    counts: {
      total: bookings.length,
      confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
      pending: bookings.filter((b) => b.status === 'Pending').length,
      cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
      whatsapp: bookings.filter((b) => b.source === 'WhatsApp').length,
      manual: bookings.filter((b) => b.source === 'Manual').length,
    },
  };
}

module.exports = { getReportsSummary };
