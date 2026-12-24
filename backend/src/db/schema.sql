CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  username VARCHAR(60) NULL UNIQUE,
  initials VARCHAR(10) NOT NULL,
  role VARCHAR(80) NOT NULL DEFAULT 'Court Administrator',
  phone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  reset_otp VARCHAR(120) NULL,
  reset_otp_expires_at DATETIME NULL,
  since_label VARCHAR(40) NOT NULL DEFAULT 'Jan 2024',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS court_settings (
  id INT PRIMARY KEY,
  court_name VARCHAR(160) NOT NULL,
  short_name VARCHAR(80) NOT NULL,
  court_count INT NOT NULL DEFAULT 1,
  court_label VARCHAR(120) NOT NULL DEFAULT 'Court 1 · Wooden Pro Surface',
  opening_time VARCHAR(20) NOT NULL DEFAULT '5:00 AM',
  closing_time VARCHAR(20) NOT NULL DEFAULT '11:00 PM',
  slot_duration VARCHAR(30) NOT NULL DEFAULT '1 Hour',
  price_per_hour INT NOT NULL DEFAULT 300,
  location VARCHAR(160) NOT NULL DEFAULT 'Kelivanam Sports Complex',
  upi_id VARCHAR(120) NOT NULL DEFAULT 'jaishivaray@upi',
  language VARCHAR(40) NOT NULL DEFAULT 'English',
  booking_alerts TINYINT(1) NOT NULL DEFAULT 1,
  payment_alerts TINYINT(1) NOT NULL DEFAULT 1,
  cancellation_alerts TINYINT(1) NOT NULL DEFAULT 1,
  daily_report TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(25) NOT NULL UNIQUE,
  bookings_count INT NOT NULL DEFAULT 0,
  total_spent INT NOT NULL DEFAULT 0,
  last_visit VARCHAR(40) NOT NULL,
  favorite_slot VARCHAR(40) NOT NULL DEFAULT '6:00 – 7:00 PM',
  tier VARCHAR(30) NOT NULL DEFAULT 'New',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(20) PRIMARY KEY,
  customer_id VARCHAR(20) NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  booking_date VARCHAR(40) NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  court VARCHAR(40) NOT NULL DEFAULT 'Court 1',
  status ENUM('Confirmed', 'Pending', 'Cancelled') NOT NULL DEFAULT 'Confirmed',
  source ENUM('WhatsApp', 'Manual') NOT NULL DEFAULT 'WhatsApp',
  court_fee INT NOT NULL DEFAULT 300,
  addons_json TEXT NULL,
  addons_total INT NOT NULL DEFAULT 0,
  amount INT NOT NULL DEFAULT 300,
  payment_status ENUM('Paid', 'Unpaid') NOT NULL DEFAULT 'Unpaid',
  payment_method ENUM('Cash', 'Online / QR') NOT NULL DEFAULT 'Cash',
  payment_note VARCHAR(255) NULL,
  payment_screenshot LONGTEXT NULL,
  created_label VARCHAR(60) NOT NULL DEFAULT 'Just now',
  paid_at_label VARCHAR(60) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_booking_date_slot (booking_date, time_slot),
  INDEX idx_booking_phone (phone),
  CONSTRAINT fk_bookings_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS blocked_slots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slot_date VARCHAR(40) NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  reason VARCHAR(255) NOT NULL DEFAULT 'Court Maintenance',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_blocked_date_slot (slot_date, time_slot)
);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(30) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  time_label VARCHAR(40) NOT NULL DEFAULT 'Just now',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  type VARCHAR(30) NOT NULL DEFAULT 'booking',
  booking_id VARCHAR(20) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(30) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  detail VARCHAR(255) NOT NULL,
  time_label VARCHAR(40) NOT NULL DEFAULT 'Just now',
  tone VARCHAR(20) NOT NULL DEFAULT 'primary',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS memberships (
  id VARCHAR(20) PRIMARY KEY,
  customer_id VARCHAR(20) NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  plan_name VARCHAR(80) NOT NULL DEFAULT 'Monthly Pass',
  monthly_fee INT NOT NULL DEFAULT 2500,
  start_date VARCHAR(20) NOT NULL,
  end_date VARCHAR(20) NOT NULL,
  status ENUM('Active', 'Paused', 'Expired') NOT NULL DEFAULT 'Active',
  payment_status ENUM('Paid', 'Unpaid') NOT NULL DEFAULT 'Paid',
  payment_method ENUM('Cash', 'Online / QR') NOT NULL DEFAULT 'Online / QR',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS expenses (
  id VARCHAR(24) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'Other',
  amount INT NOT NULL,
  expense_date VARCHAR(20) NOT NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
