const Alert = require('../models/Alert');

// @route GET /api/alerts
const getAlerts = async (req, res) => {
    try {
        const alerts = await Alert.find().populate('created_by', 'name').sort({ createdAt: -1 });
        res.json(alerts);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching alerts' });
    }
};

// @route POST /api/alerts
const createAlert = async (req, res) => {
    try {
        const { title, description, severity, latitude, longitude, radius_km } = req.body;

        if (!title || !description) {
            return res.status(400).json({ message: 'Please provide title and description' });
        }

        const alert = await Alert.create({
            title, description,
            severity: severity || 'Moderate',
            latitude, longitude,
            radius_km: radius_km || 10,
            created_by: req.user.id
        });

        req.io.emit('new_alert', alert);
        res.status(201).json(alert);
    } catch (error) {
        console.error('Alert error:', error);
        res.status(500).json({ message: 'Server error creating alert' });
    }
};

module.exports = { getAlerts, createAlert };
