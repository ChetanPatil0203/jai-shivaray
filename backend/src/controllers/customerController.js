const customerService = require('../services/customerService');
const { asyncHandler } = require('../middleware/auth');

exports.listCustomers = asyncHandler(async (req, res) => {
  const result = await customerService.listCustomers();
  res.json(result);
});

exports.getCustomerDetails = asyncHandler(async (req, res) => {
  const result = await customerService.getCustomerDetails(req.params.id);
  res.json(result);
});
