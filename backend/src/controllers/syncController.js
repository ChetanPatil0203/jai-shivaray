const syncService = require('../services/syncService');
const { asyncHandler } = require('../middleware/auth');

exports.syncFromDevice = asyncHandler(async (req, res) => {
  const result = await syncService.syncFromDevice(req.admin.id, req.body || {});
  res.json(result);
});
