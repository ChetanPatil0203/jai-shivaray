const express = require('express');
const bootstrapController = require('../controllers/bootstrapController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, bootstrapController.getBootstrap);

module.exports = router;
