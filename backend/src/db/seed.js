const bcrypt = require('bcryptjs');

async function seedIfEmpty(pool) {
  const [[{ adminCount }]] = await pool.query('SELECT COUNT(*) AS adminCount FROM admins');
  if (adminCount === 0) {
    const hash = await bcrypt.hash('shivaray123', 10);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const sinceLabel = `${months[now.getMonth()]} ${now.getFullYear()}`;
    await pool.query(
      `INSERT INTO admins (name, username, initials, role, phone, email, password_hash, since_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Chetan Mangal Patil',
        'jskclub',
        'CM',
        'Court Administrator',
        '8956320427',
        'admin@jaishivaray.in',
        hash,
        sinceLabel,
      ],
    );
  }

  const [[{ settingsCount }]] = await pool.query('SELECT COUNT(*) AS settingsCount FROM court_settings');
  if (settingsCount === 0) {
    await pool.query(
      `INSERT INTO court_settings
        (id, court_name, short_name, court_count, court_label, opening_time, closing_time, slot_duration, price_per_hour, location, upi_id, language, booking_alerts, payment_alerts, cancellation_alerts, daily_report)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        1,
        'Jai Shivaray Kelivanam Badminton Court',
        'Jai Shivaray Kelivanam',
        1,
        'Court 1 · Wooden Pro Surface',
        '5:00 AM',
        '11:00 PM',
        '1 Hour',
        300,
        'Service Road, beside Jain Mandir, behind Gujral Petrol Pump, Dadawadi, Jalgaon',
        'Getepay.jjtsblqr1088776@axisbank',
        'English',
        1,
        1,
        1,
        0,
      ],
    );
  }
}

module.exports = { seedIfEmpty };
