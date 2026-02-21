const express = require('express');
const router = express.Router();
const { getAlerts, createAlert } = require('../controllers/alertController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', getAlerts);
router.post('/', protect, authorize('Admin', 'Rescue Team'), createAlert);

module.exports = router;
