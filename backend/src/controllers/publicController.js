const publicService = require('../services/publicService');
const { asyncHandler } = require('../middleware/auth');

exports.getPublicInfo = asyncHandler(async (req, res) => {
  const data = await publicService.getPublicInfo();
  res.json(data);
});

exports.getPublicSlots = asyncHandler(async (req, res) => {
  const data = await publicService.getPublicSlots(req.query.date);
  res.json(data);
});

exports.createCustomerBooking = asyncHandler(async (req, res) => {
  const result = await publicService.createCustomerBooking({
    ...(req.body || {}),
    authenticatedPhone: req.customer?.phoneDigits,
  });
  res.status(201).json(result);
});

exports.requestCustomerOtp = asyncHandler(async (req, res) => {
  const result = await publicService.requestCustomerOtp(req.body || {});
  res.json(result);
});

exports.verifyCustomerOtp = asyncHandler(async (req, res) => {
  const result = await publicService.verifyCustomerOtp(req.body || {});
  res.json(result);
});

exports.registerCustomerWithOtp = asyncHandler(async (req, res) => {
  const result = await publicService.registerCustomerWithOtp(req.body || {});
  res.status(201).json(result);
});

exports.loginCustomerWithPassword = asyncHandler(async (req, res) => {
  const result = await publicService.loginCustomerWithPassword(req.body || {});
  res.json(result);
});

exports.registerCustomerWithPassword = asyncHandler(async (req, res) => {
  const result = await publicService.registerCustomerWithPassword(req.body || {});
  res.status(201).json(result);
});

exports.resetCustomerPassword = asyncHandler(async (req, res) => {
  const result = await publicService.resetCustomerPassword(req.body || {});
  res.json(result);
});

exports.getCustomerBookings = asyncHandler(async (req, res) => {
  const result = await publicService.getCustomerBookings(req.customer.phoneDigits);
  res.json(result);
});

exports.cancelCustomerBooking = asyncHandler(async (req, res) => {
  const result = await publicService.cancelCustomerBooking(req.customer.phoneDigits, req.params.id);
  res.json(result);
});

exports.rescheduleCustomerBooking = asyncHandler(async (req, res) => {
  const result = await publicService.rescheduleCustomerBooking(
    req.customer.phoneDigits,
    req.params.id,
    req.body || {},
  );
  res.json(result);
});
