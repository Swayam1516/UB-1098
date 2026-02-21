const express = require('express');
const router = express.Router();
const { triggerSOS, getSOSRequests, updateSOSStatus } = require('../controllers/sosController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.post('/', protect, triggerSOS);
router.get('/', protect, authorize('Admin', 'Rescue Team'), getSOSRequests);
router.put('/:id', protect, authorize('Admin', 'Rescue Team'), updateSOSStatus);

module.exports = router;
