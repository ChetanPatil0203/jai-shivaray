require('dotenv').config();
const { initializeDatabase, pool } = require('../config/db');

(async () => {
  try {
    await initializeDatabase();
    console.log('MySQL database initialized and seeded successfully.');
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exit(1);
  }
})();
