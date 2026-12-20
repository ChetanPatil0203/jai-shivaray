const express = require('express');
const slotController = require('../controllers/slotController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', slotController.getSlots);
router.post('/block', slotController.blockSlot);
router.delete('/block', slotController.unblockSlot);
router.post('/block-bulk', slotController.blockBulkSlots);
router.post('/unblock-bulk', slotController.unblockBulkSlots);

module.exports = router;
