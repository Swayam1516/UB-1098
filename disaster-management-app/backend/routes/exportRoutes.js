const express = require('express');
const router = express.Router();
const { exportCSV, exportPDF } = require('../controllers/exportController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/csv', protect, exportCSV);
router.get('/pdf', protect, exportPDF);

module.exports = router;
