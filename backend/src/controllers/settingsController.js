const settingsService = require('../services/settingsService');
const { asyncHandler } = require('../middleware/auth');

exports.getSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.getSettings();
  res.json(result);
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.updateSettings(req.body || {});
  res.json(result);
});

exports.resetDemoData = asyncHandler(async (req, res) => {
  const result = await settingsService.resetDemoData();
  res.json(result);
});
