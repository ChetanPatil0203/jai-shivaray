const bookingService = require('../services/bookingService');
const { asyncHandler } = require('../middleware/auth');

exports.listBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.listBookings(req.query);
  res.json(result);
});

exports.getBookingById = asyncHandler(async (req, res) => {
  const result = await bookingService.getBookingById(req.params.id);
  res.json(result);
});

exports.createBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.createBatchBookings(req.body || {});
  res.status(201).json(result);
});

exports.confirmBooking = asyncHandler(async (req, res) => {
  const result = await bookingService.confirmBooking(req.params.id);
  res.json(result);
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const result = await bookingService.cancelBooking(req.params.id);
  res.json(result);
});

exports.updateAddons = asyncHandler(async (req, res) => {
  const result = await bookingService.updateBookingAddons(req.params.id, req.body?.addons || []);
  res.json(result);
});
