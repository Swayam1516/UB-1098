const express = require('express');
const router = express.Router();
const { getPersonnel, addPersonnel } = require('../controllers/rescuePersonnelController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', getPersonnel); // public — anyone can view rescue contacts
router.post('/', protect, authorize('Admin'), addPersonnel);

module.exports = router;

