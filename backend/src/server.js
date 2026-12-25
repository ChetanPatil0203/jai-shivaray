require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeDatabase, pool } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const bootstrapRoutes = require('./routes/bootstrapRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const slotRoutes = require('./routes/slotRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const customerRoutes = require('./routes/customerRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const membershipRoutes = require('./routes/membershipRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const syncRoutes = require('./routes/syncRoutes');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ ok: true, database: 'connected', service: 'jai-shivaray-badminton-backend' });
  } catch (err) {
    return res.status(500).json({ ok: false, database: 'disconnected', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/bootstrap', bootstrapRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);

// Global error handler
app.use((err, req, res, _next) => {
  if (!err.status || err.status >= 500) {
    console.error('[API Error]', err);
  }
  const body = { error: err.message || 'Internal server error' };
  if (err.data) {
    Object.assign(body, err.data);
  }
  res.status(err.status || 500).json(body);
});

async function start() {
  try {
    await initializeDatabase();
    console.log('MySQL connected and schema/seed verified.');
  } catch (err) {
    console.error('MySQL initialization warning:', err.message);
    console.error('Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in backend/.env');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jai Shivaray Badminton API listening on http://localhost:${PORT}`);
  });
}

start();
