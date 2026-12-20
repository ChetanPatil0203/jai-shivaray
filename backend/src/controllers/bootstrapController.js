const bootstrapService = require('../services/bootstrapService');
const { asyncHandler } = require('../middleware/auth');

exports.getBootstrap = asyncHandler(async (req, res) => {
  const data = await bootstrapService.getBootstrapData(req.admin.id);
  res.json(data);
});
