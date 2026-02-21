const express = require('express');
const router = express.Router();
const { submitReport, getReports } = require('../controllers/reportController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/', protect, submitReport);
router.get('/', getReports);

module.exports = router;
