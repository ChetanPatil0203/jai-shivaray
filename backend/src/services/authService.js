const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { computeInitials, mapAdmin, normalizePhoneDigits } = require('../db/mappers');
const { signAdminToken } = require('../middleware/auth');
const AppError = require('../utils/AppError');

function findAdminByIdentifier(rows, { username, phone }) {
  const cleanUser = String(username || phone || '').trim().toLowerCase();
  const digits = normalizePhoneDigits(phone || username);
  return rows.find(
    (r) =>
      (cleanUser && String(r.username || '').trim().toLowerCase() === cleanUser) ||
      (digits.length === 10 && normalizePhoneDigits(r.phone) === digits),
  );
}

async function loginAdmin({ username, phone, password, deviceId }) {
  const cleanUser = String(username || phone || '').trim();
  if (!cleanUser || !password) {
    throw new AppError(400, 'Enter your admin username and password.');
  }

  const [rows] = await pool.query('SELECT * FROM admins');
  const admin = findAdminByIdentifier(rows, { username, phone });
  if (!admin) {
    throw new AppError(401, 'Invalid username or password.');
  }

  const valid = await bcrypt.compare(String(password), admin.password_hash);
  if (!valid) {
    throw new AppError(401, 'Invalid username or password.');
  }

  const sessionId = crypto.randomUUID();
  const cleanDeviceId = deviceId ? String(deviceId).trim().slice(0, 120) : null;
  await pool.query(
    `INSERT INTO admin_sessions (session_id, admin_user_id, device_id, is_active, expires_at)
     VALUES (?, ?, ?, 1, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
    [sessionId, admin.id, cleanDeviceId],
  );

  const token = signAdminToken(admin, sessionId);
  return { token, sessionId, admin: mapAdmin(admin) };
}

async function logoutAdminSession({ adminUserId, sessionId, deviceToken }) {
  if (sessionId) {
    await pool.query(
      'UPDATE admin_sessions SET is_active = 0, revoked_at = NOW() WHERE session_id = ? AND admin_user_id = ?',
      [sessionId, adminUserId],
    );
    await pool.query(
      'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE session_id = ? AND admin_user_id = ?',
      [sessionId, adminUserId],
    );
  }
  const cleanToken = String(deviceToken || '').trim();
  if (cleanToken) {
    await pool.query(
      'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_token = ? AND admin_user_id = ?',
      [cleanToken, adminUserId],
    );
  }
  return { loggedOut: true };
}

async function requestPasswordReset({ username, phone }) {
  const cleanUser = String(username || phone || '').trim();
  if (!cleanUser) {
    throw new AppError(400, 'Enter your registered admin username or mobile number.');
  }

  const [rows] = await pool.query('SELECT id, username, phone FROM admins');
  const admin = findAdminByIdentifier(rows, { username, phone });
  if (!admin) {
    throw new AppError(404, 'No admin account found for this username.');
  }

  const otp = String(Math.floor(1000 + Math.random() * 9000));
  const otpHash = await bcrypt.hash(otp, 8);
  await pool.query(
    'UPDATE admins SET reset_otp = ?, reset_otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE id = ?',
    [otpHash, admin.id],
  );
  console.log(`[Password Reset OTP] Admin (${admin.username || admin.phone}): ${otp} (valid 10m)`);

  return {
    sent: true,
    expiresInMinutes: 10,
    ...(process.env.SMS_PROVIDER ? {} : { devOtp: otp }),
    message: `Verification code generated for ${admin.username || admin.phone}`,
  };
}

async function resetAdminPassword({ username, phone, otp, newPassword }) {
  const cleanOtp = String(otp || '').trim();
  if (cleanOtp.length !== 4) {
    throw new AppError(400, 'Enter the 4-digit OTP.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new AppError(400, 'New password must be at least 6 characters.');
  }

  const [rows] = await pool.query('SELECT id, username, phone, reset_otp, reset_otp_expires_at FROM admins');
  const admin = findAdminByIdentifier(rows, { username, phone });
  if (!admin) {
    throw new AppError(404, 'Admin account not found.');
  }
  if (!admin.reset_otp || !admin.reset_otp_expires_at || new Date(admin.reset_otp_expires_at) <= new Date()) {
    throw new AppError(400, 'OTP has expired or was not requested. Request a new code.');
  }
  const otpValid = await bcrypt.compare(cleanOtp, admin.reset_otp);
  if (!otpValid) {
    throw new AppError(400, 'Invalid OTP. Please check your code and try again.');
  }

  const hash = await bcrypt.hash(String(newPassword), 10);
  await pool.query(
    'UPDATE admins SET password_hash = ?, reset_otp = NULL, reset_otp_expires_at = NULL WHERE id = ?',
    [hash, admin.id],
  );
  return { updated: true };
}

async function getAdminProfile(adminId) {
  const [rows] = await pool.query('SELECT * FROM admins WHERE id = ?', [adminId]);
  if (!rows.length) {
    throw new AppError(404, 'Admin not found.');
  }
  return { admin: mapAdmin(rows[0]) };
}

async function updateAdminProfile(adminId, { name, phone }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  if (!cleanName || normalizePhoneDigits(cleanPhone).length < 10) {
    throw new AppError(400, 'Enter a valid full name and 10-digit mobile number.');
  }

  const initials = computeInitials(cleanName);
  await pool.query('UPDATE admins SET name = ?, initials = ?, phone = ? WHERE id = ?', [
    cleanName,
    initials,
    cleanPhone,
    adminId,
  ]);
  const [rows] = await pool.query('SELECT * FROM admins WHERE id = ?', [adminId]);
  return { admin: mapAdmin(rows[0]) };
}

async function changeAdminPassword(adminId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    throw new AppError(400, 'Enter current password and a 6+ character new password.');
  }

  const [rows] = await pool.query('SELECT * FROM admins WHERE id = ?', [adminId]);
  if (!rows.length) {
    throw new AppError(404, 'Admin not found.');
  }

  const matches = await bcrypt.compare(String(currentPassword), rows[0].password_hash);
  if (!matches) {
    throw new AppError(400, 'Current password is incorrect.');
  }

  const nextHash = await bcrypt.hash(String(newPassword), 10);
  await pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [nextHash, adminId]);
  return { updated: true };
}

module.exports = {
  loginAdmin,
  logoutAdminSession,
  requestPasswordReset,
  resetAdminPassword,
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
};
