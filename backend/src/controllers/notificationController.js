const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../middleware/auth');

exports.listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications();
  res.json(result);
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllRead();
  res.json(result);
});

exports.markRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markRead(req.params.id);
  res.json(result);
});
