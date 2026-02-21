const express = require('express');
const router = express.Router();
const { getWeather } = require('../controllers/weatherController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/', getWeather); // Protect ideally, but we'll leave open for widget testing

module.exports = router;
