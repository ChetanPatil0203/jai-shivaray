const express = require('express');
const customerController = require('../controllers/customerController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', customerController.listCustomers);
router.get('/:id', customerController.getCustomerDetails);

module.exports = router;
