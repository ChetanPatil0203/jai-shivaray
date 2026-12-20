const paymentService = require('../services/paymentService');
const { asyncHandler } = require('../middleware/auth');

exports.listPayments = asyncHandler(async (req, res) => {
  const result = await paymentService.listPaymentsWithSummary();
  res.json(result);
});

exports.updatePayment = asyncHandler(async (req, res) => {
  const result = await paymentService.updatePaymentManual(req.params.bookingId, req.body || {});
  res.json(result);
});
