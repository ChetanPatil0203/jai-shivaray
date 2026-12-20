const membershipService = require('../services/membershipService');
const { asyncHandler } = require('../middleware/auth');

exports.listMemberships = asyncHandler(async (req, res) => {
  const result = await membershipService.listMemberships();
  res.json(result);
});

exports.createMembership = asyncHandler(async (req, res) => {
  const result = await membershipService.createMembership(req.body || {});
  res.status(201).json(result);
});

exports.renewMembership = asyncHandler(async (req, res) => {
  const result = await membershipService.renewMembership(req.params.id, req.body || {});
  res.json(result);
});

exports.updateMembershipStatus = asyncHandler(async (req, res) => {
  const result = await membershipService.updateMembershipStatus(req.params.id, req.body || {});
  res.json(result);
});

exports.deleteMembership = asyncHandler(async (req, res) => {
  const result = await membershipService.deleteMembership(req.params.id);
  res.json(result);
});
