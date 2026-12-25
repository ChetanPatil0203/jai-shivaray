const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const { seedIfEmpty } = require('../db/seed');
const { toDateKey } = require('../db/mappers');

const DB_NAME = process.env.DB_NAME || 'jai_shivaray_badminton';

function getDbConfig(withDatabase = true) {
  const rawUri = process.env.DATABASE_URL || process.env.MYSQL_URL || '';
  if (rawUri) {
    const parsed = new URL(rawUri);
    const dbFromUri = parsed.pathname.replace(/^\//, '') || DB_NAME;
    const cfg = {
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 5,
      idleTimeout: 60000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 15000,
      queueLimit: 0,
      multipleStatements: true,
    };
    if (withDatabase) cfg.database = dbFromUri;
    if (process.env.DB_SSL === 'true') {
      cfg.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: false };
    }
    return cfg;
  }

  const cfg = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: 60000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 15000,
    queueLimit: 0,
    multipleStatements: true,
  };
  if (withDatabase) {
    cfg.database = DB_NAME;
  }
  if (process.env.DB_SSL === 'true') {
    cfg.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: false };
  }
  return cfg;
}

const pool = mysql.createPool(getDbConfig(true));

async function ensureColumn(tableName, columnName, definitionSql) {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName],
  );
  if (!cols.length) {
    await pool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN ${definitionSql}`);
  }
}

async function migrateLegacyDates() {
  const today = toDateKey(0);
  const tomorrow = toDateKey(1);
  const yesterday = toDateKey(-1);

  const pairs = [
    ['Today', today],
    ['Tomorrow', tomorrow],
    ['Yesterday', yesterday],
  ];

  for (const [legacyLabel, isoDate] of pairs) {
    await pool.query('UPDATE bookings SET booking_date = ? WHERE booking_date = ?', [isoDate, legacyLabel]);
    await pool.query('UPDATE customers SET last_visit = ? WHERE last_visit = ?', [isoDate, legacyLabel]);

    // Update blocked_slots without colliding on unique key (slot_date, time_slot)
    const [legacyBlocks] = await pool.query(
      'SELECT id, time_slot FROM blocked_slots WHERE slot_date = ?',
      [legacyLabel],
    );
    for (const row of legacyBlocks) {
      const [exists] = await pool.query(
        'SELECT id FROM blocked_slots WHERE slot_date = ? AND time_slot = ? LIMIT 1',
        [isoDate, row.time_slot],
      );
      if (exists.length) {
        await pool.query('DELETE FROM blocked_slots WHERE id = ?', [row.id]);
      } else {
        await pool.query('UPDATE blocked_slots SET slot_date = ? WHERE id = ?', [isoDate, row.id]);
      }
    }
  }

  await pool.query('UPDATE bookings SET court_fee = amount WHERE addons_total = 0 AND court_fee <> amount');
}

async function initializeDatabase() {
  const targetCfg = getDbConfig(true);
  const targetDbName = targetCfg.database || DB_NAME;
  const bootstrapConn = await mysql.createConnection(getDbConfig(false));
  try {
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${targetDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
    );
  } catch (err) {
    // Managed cloud MySQL providers (e.g. Aiven/TiDB/Railway) pre-create the database
    if (err?.code !== 'ER_DBACCESS_DENIED_ERROR' && err?.code !== 'ER_ACCESS_DENIED_ERROR') {
      throw err;
    }
  } finally {
    await bootstrapConn.end();
  }

  const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);

  // Non-destructive column migrations for existing installations
  await ensureColumn('admins', 'username', 'username VARCHAR(60) NULL UNIQUE AFTER name');
  await pool.query("UPDATE admins SET username = 'jskclub' WHERE username IS NULL OR username = ''");
  await ensureColumn('admins', 'reset_otp', 'reset_otp VARCHAR(120) NULL AFTER password_hash');
  await ensureColumn('admins', 'reset_otp_expires_at', 'reset_otp_expires_at DATETIME NULL AFTER reset_otp');
  await ensureColumn('court_settings', 'upi_id', "upi_id VARCHAR(120) NOT NULL DEFAULT 'jaishivaray@upi' AFTER location");
  await ensureColumn('customers', 'email', 'email VARCHAR(120) NULL AFTER phone');
  await ensureColumn('customers', 'password_hash', 'password_hash VARCHAR(255) NULL AFTER email');
  await ensureColumn('bookings', 'court_fee', 'court_fee INT NOT NULL DEFAULT 300 AFTER source');
  await ensureColumn('bookings', 'addons_json', 'addons_json TEXT NULL AFTER court_fee');
  await ensureColumn('bookings', 'addons_total', 'addons_total INT NOT NULL DEFAULT 0 AFTER addons_json');
  await ensureColumn('bookings', 'payment_screenshot', 'payment_screenshot LONGTEXT NULL AFTER payment_note');
  await ensureColumn('notifications', 'notification_type', 'notification_type VARCHAR(50) NULL AFTER type');
  await ensureColumn('notifications', 'customer_name', 'customer_name VARCHAR(120) NULL AFTER booking_id');
  await ensureColumn('notifications', 'booking_date', 'booking_date VARCHAR(40) NULL AFTER customer_name');
  await ensureColumn('notifications', 'start_time', 'start_time VARCHAR(20) NULL AFTER booking_date');
  await ensureColumn('notifications', 'end_time', 'end_time VARCHAR(20) NULL AFTER start_time');

  await migrateLegacyDates();
  await seedIfEmpty(pool);
}

module.exports = {
  pool,
  initializeDatabase,
};
