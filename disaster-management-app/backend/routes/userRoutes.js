const express = require('express');
const router = express.Router();
const { updateLocation, getCitizenLocations, togglePrivacy } = require('../controllers/userController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.put('/location', protect, updateLocation);
router.get('/citizens/locations', protect, authorize('Admin', 'Rescue Team'), getCitizenLocations);
router.put('/privacy', protect, togglePrivacy);

module.exports = router;
