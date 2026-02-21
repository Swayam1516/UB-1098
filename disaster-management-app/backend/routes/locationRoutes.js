const express = require('express');
const router = express.Router();
const { getLocations, addLocation } = require('../controllers/locationController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', getLocations);
router.post('/', protect, authorize('Admin', 'Rescue Team'), addLocation);

module.exports = router;
