const express = require('express');
const adminDeviceController = require('../controllers/adminDeviceController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/devices/register', adminDeviceController.registerDevice);
router.post('/devices/refresh-token', adminDeviceController.refreshToken);
router.post('/devices/logout', adminDeviceController.logoutDevice);

router.get('/notifications', adminDeviceController.listNotifications);
router.patch('/notifications/read-all', adminDeviceController.markAllNotificationsRead);
router.patch('/notifications/:id/read', adminDeviceController.markNotificationRead);

module.exports = router;
