const express = require('express');
const syncController = require('../controllers/syncController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, syncController.syncFromDevice);

module.exports = router;
