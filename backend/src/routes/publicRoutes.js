const express = require('express');
const publicController = require('../controllers/publicController');
const { requireCustomerAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/info', publicController.getPublicInfo);
router.get('/slots', publicController.getPublicSlots);
router.post('/bookings', requireCustomerAuth, publicController.createCustomerBooking);

router.post('/my-bookings/request-otp', publicController.requestCustomerOtp);
router.post('/my-bookings/verify-otp', publicController.verifyCustomerOtp);
router.post('/my-bookings/register', publicController.registerCustomerWithOtp);
router.get('/my-bookings', requireCustomerAuth, publicController.getCustomerBookings);
router.patch('/my-bookings/:id/cancel', requireCustomerAuth, publicController.cancelCustomerBooking);
router.patch('/my-bookings/:id/reschedule', requireCustomerAuth, publicController.rescheduleCustomerBooking);

module.exports = router;
