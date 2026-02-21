const express = require('express');
const router = express.Router();

// Mock Prediction logic
// In a real app, this might call a Python microservice with ML models
router.get('/predict', (req, res) => {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
        return res.status(400).json({ message: 'Latitude and Longitude required for prediction' });
    }

    // Generate mock risk scores based on coordinates (pseudo-random for demo)
    const baseRisk = (Math.abs(parseFloat(lat)) + Math.abs(parseFloat(lng))) % 100;
    
    const predictions = {
        location: { lat, lng },
        risks: [
            { type: 'Flood', score: Math.min(baseRisk * 1.5, 99).toFixed(1) },
            { type: 'Earthquake', score: Math.min(baseRisk * 0.8, 99).toFixed(1) },
            { type: 'Cyclone', score: Math.min(baseRisk * 1.2, 99).toFixed(1) }
        ],
        message: 'Prediction based on historical data model'
    };

    res.json(predictions);
});

module.exports = router;
