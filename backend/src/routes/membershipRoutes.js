const express = require('express');
const membershipController = require('../controllers/membershipController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', membershipController.listMemberships);
router.post('/', membershipController.createMembership);
router.patch('/:id/renew', membershipController.renewMembership);
router.patch('/:id/status', membershipController.updateMembershipStatus);
router.delete('/:id', membershipController.deleteMembership);

module.exports = router;
