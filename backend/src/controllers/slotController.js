const slotService = require('../services/slotService');
const { asyncHandler } = require('../middleware/auth');

exports.getSlots = asyncHandler(async (req, res) => {
  const result = await slotService.getSlotsForDate(String(req.query.date || 'Today'));
  res.json(result);
});

exports.blockSlot = asyncHandler(async (req, res) => {
  const result = await slotService.blockSlot(req.body || {});
  res.json(result);
});

exports.unblockSlot = asyncHandler(async (req, res) => {
  const date = req.body?.date || req.query?.date || 'Today';
  const time = req.body?.time || req.query?.time;
  const result = await slotService.unblockSlot({ date, time });
  res.json(result);
});

exports.blockBulkSlots = asyncHandler(async (req, res) => {
  const result = await slotService.blockBulkSlots(req.body || {});
  res.json(result);
});

exports.unblockBulkSlots = asyncHandler(async (req, res) => {
  const result = await slotService.unblockBulkSlots(req.body || {});
  res.json(result);
});
