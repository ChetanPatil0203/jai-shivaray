const express = require('express');
const bookingController = require('../controllers/bookingController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', bookingController.listBookings);
router.get('/:id', bookingController.getBookingById);
router.post('/', bookingController.createBookings);
router.patch('/:id/confirm', bookingController.confirmBooking);
router.patch('/:id/cancel', bookingController.cancelBooking);
router.patch('/:id/addons', bookingController.updateAddons);

module.exports = router;
