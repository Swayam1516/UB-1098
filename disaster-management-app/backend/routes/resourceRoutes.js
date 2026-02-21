const express = require('express');
const router = express.Router();
const { getResources, manageResource, updateResource, deleteResource } = require('../controllers/resourceController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', getResources);
router.post('/', protect, authorize('Admin', 'Volunteer', 'Rescue Team'), manageResource);
router.put('/:id', protect, authorize('Admin', 'Rescue Team'), updateResource);
router.delete('/:id', protect, authorize('Admin', 'Rescue Team'), deleteResource);

module.exports = router;
