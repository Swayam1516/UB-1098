const express = require('express');
const router = express.Router();
const { getMissingPersons, reportMissingPerson, updateMissingStatus, upload } = require('../controllers/missingPersonController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.get('/', getMissingPersons);
router.post('/', protect, upload.single('photo'), reportMissingPerson); // any authenticated user can report
router.put('/:id', protect, authorize('Admin', 'Rescue Team'), updateMissingStatus);

module.exports = router;

