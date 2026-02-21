const express = require('express');
const router = express.Router();
const { getReports, createReport, upload } = require('../controllers/incidentController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/', getReports);
router.post('/', protect, upload.single('media'), createReport);

module.exports = router;
