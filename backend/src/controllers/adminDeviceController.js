const deviceService = require('../services/deviceService');
const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../middleware/auth');

exports.registerDevice = asyncHandler(async (req, res) => {
  const result = await deviceService.registerAdminDevice({
    adminUserId: req.admin.id,
    sessionId: req.admin.sid || null,
    deviceToken: req.body?.deviceToken || req.body?.device_token,
    devicePlatform: req.body?.devicePlatform || req.body?.device_platform || 'android',
    deviceId: req.body?.deviceId || req.body?.device_id || null,
  });
  res.json(result);
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const result = await deviceService.refreshAdminDeviceToken({
    adminUserId: req.admin.id,
    sessionId: req.admin.sid || null,
    oldToken: req.body?.oldToken || req.body?.old_token || null,
    newToken: req.body?.newToken || req.body?.new_token || req.body?.deviceToken || req.body?.device_token,
    devicePlatform: req.body?.devicePlatform || req.body?.device_platform || 'android',
    deviceId: req.body?.deviceId || req.body?.device_id || null,
  });
  res.json(result);
});

exports.logoutDevice = asyncHandler(async (req, res) => {
  const result = await deviceService.logoutAdminDevice({
    adminUserId: req.admin.id,
    sessionId: req.admin.sid || null,
    deviceToken: req.body?.deviceToken || req.body?.device_token || null,
    deviceId: req.body?.deviceId || req.body?.device_id || null,
  });
  res.json(result);
});

exports.listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications();
  res.json(result);
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markRead(req.params.id);
  res.json(result);
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllRead();
  res.json(result);
});
