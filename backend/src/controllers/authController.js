const authService = require('../services/authService');
const { asyncHandler } = require('../middleware/auth');

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body || {});
  res.json(result);
});

exports.logout = asyncHandler(async (req, res) => {
  const result = await authService.logoutAdminSession({
    adminUserId: req.admin.id,
    sessionId: req.admin.sid || null,
    deviceToken: req.body?.deviceToken || req.body?.device_token || null,
  });
  res.json(result);
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body || {});
  res.json(result);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetAdminPassword(req.body || {});
  res.json(result);
});

exports.getProfile = asyncHandler(async (req, res) => {
  const result = await authService.getAdminProfile(req.admin.id);
  res.json(result);
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const result = await authService.updateAdminProfile(req.admin.id, req.body || {});
  res.json(result);
});

exports.changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeAdminPassword(req.admin.id, req.body || {});
  res.json(result);
});
