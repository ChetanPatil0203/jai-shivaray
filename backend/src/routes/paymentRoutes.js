const express = require('express');
const paymentController = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', paymentController.listPayments);
router.patch('/:bookingId', paymentController.updatePayment);

module.exports = router;
