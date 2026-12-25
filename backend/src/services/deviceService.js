const crypto = require('crypto');
const { pool } = require('../config/db');
const AppError = require('../utils/AppError');

async function ensureActiveSession({ adminUserId, sessionId, deviceId }) {
  if (sessionId) {
    const [rows] = await pool.query(
      'SELECT session_id, is_active, expires_at FROM admin_sessions WHERE session_id = ? AND admin_user_id = ? LIMIT 1',
      [sessionId, adminUserId],
    );
    if (!rows.length || !rows[0].is_active || new Date(rows[0].expires_at) <= new Date()) {
      throw new AppError(401, 'Admin login session is inactive or expired.');
    }
    if (deviceId) {
      await pool.query(
        'UPDATE admin_sessions SET device_id = COALESCE(device_id, ?) WHERE session_id = ?',
        [deviceId, sessionId],
      );
    }
    return sessionId;
  }

  // Fallback for legacy stateless admin token minted before session tracking
  const generatedSid = crypto.randomUUID();
  await pool.query(
    `INSERT INTO admin_sessions (session_id, admin_user_id, device_id, is_active, expires_at)
     VALUES (?, ?, ?, 1, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
    [generatedSid, adminUserId, deviceId || null],
  );
  return generatedSid;
}

async function registerAdminDevice({ adminUserId, sessionId, deviceToken, devicePlatform, deviceId }) {
  const cleanToken = String(deviceToken || '').trim();
  const cleanPlatform = String(devicePlatform || 'android').trim().toLowerCase().slice(0, 30) || 'android';
  const cleanDeviceId = deviceId ? String(deviceId).trim().slice(0, 120) : null;

  if (!cleanToken || cleanToken.length < 16) {
    throw new AppError(400, 'A valid device push token is required.');
  }

  const activeSessionId = await ensureActiveSession({
    adminUserId,
    sessionId,
    deviceId: cleanDeviceId,
  });

  if (cleanDeviceId) {
    await pool.query(
      `UPDATE admin_device_tokens
       SET is_active = 0, updated_at = NOW()
       WHERE session_id = ? AND device_id = ? AND device_token <> ?`,
      [activeSessionId, cleanDeviceId, cleanToken],
    );
  }

  await pool.query(
    `INSERT INTO admin_device_tokens
      (admin_user_id, session_id, device_token, device_platform, device_id, is_active, last_seen)
     VALUES (?, ?, ?, ?, ?, 1, NOW())
     ON DUPLICATE KEY UPDATE
       admin_user_id = VALUES(admin_user_id),
       session_id = VALUES(session_id),
       device_platform = VALUES(device_platform),
       device_id = COALESCE(VALUES(device_id), device_id),
       is_active = 1,
       last_seen = NOW(),
       updated_at = NOW()`,
    [adminUserId, activeSessionId, cleanToken, cleanPlatform, cleanDeviceId],
  );

  const [rows] = await pool.query(
    'SELECT id, admin_user_id, session_id, device_platform, device_id, is_active, last_seen FROM admin_device_tokens WHERE device_token = ? LIMIT 1',
    [cleanToken],
  );

  return {
    registered: true,
    sessionId: activeSessionId,
    device: rows[0] || null,
  };
}

async function refreshAdminDeviceToken({ adminUserId, sessionId, oldToken, newToken, devicePlatform, deviceId }) {
  const cleanNew = String(newToken || '').trim();
  const cleanOld = String(oldToken || '').trim();

  if (!cleanNew || cleanNew.length < 16) {
    throw new AppError(400, 'A valid new device push token is required.');
  }

  if (cleanOld && cleanOld !== cleanNew) {
    if (sessionId) {
      await pool.query(
        'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_token = ? AND session_id = ? AND admin_user_id = ?',
        [cleanOld, sessionId, adminUserId],
      );
    } else {
      await pool.query(
        'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_token = ? AND admin_user_id = ?',
        [cleanOld, adminUserId],
      );
    }
  }

  return registerAdminDevice({
    adminUserId,
    sessionId,
    deviceToken: cleanNew,
    devicePlatform,
    deviceId,
  });
}

async function logoutAdminDevice({ adminUserId, sessionId, deviceToken, deviceId }) {
  const cleanToken = String(deviceToken || '').trim();
  const cleanDeviceId = deviceId ? String(deviceId).trim().slice(0, 120) : '';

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

  if (cleanToken) {
    await pool.query(
      'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_token = ? AND admin_user_id = ?',
      [cleanToken, adminUserId],
    );
  } else if (!sessionId && cleanDeviceId) {
    await pool.query(
      'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_id = ? AND admin_user_id = ?',
      [cleanDeviceId, adminUserId],
    );
  }

  return {
    loggedOut: true,
    sessionRevoked: Boolean(sessionId),
  };
}

async function listEligibleAdminDevices() {
  const [rows] = await pool.query(
    `SELECT t.id, t.admin_user_id, t.session_id, t.device_token, t.device_platform
     FROM admin_device_tokens t
     INNER JOIN admin_sessions s ON s.session_id = t.session_id
     WHERE t.is_active = 1
       AND s.is_active = 1
       AND s.expires_at > NOW()`,
  );
  return rows;
}

module.exports = {
  registerAdminDevice,
  refreshAdminDeviceToken,
  logoutAdminDevice,
  listEligibleAdminDevices,
};
