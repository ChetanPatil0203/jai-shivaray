const reportService = require('../services/reportService');
const { asyncHandler } = require('../middleware/auth');

exports.getReports = asyncHandler(async (req, res) => {
  const result = await reportService.getReportsSummary();
  res.json(result);
});
