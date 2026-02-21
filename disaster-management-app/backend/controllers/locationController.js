const Location = require('../models/Location');

// @route GET /api/locations
const getLocations = async (req, res) => {
    try {
        const locations = await Location.find().sort({ createdAt: -1 });
        res.json(locations);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching locations' });
    }
};

// @route POST /api/locations
const addLocation = async (req, res) => {
    try {
        const { name, latitude, longitude, type, severity } = req.body;

        if (!name || !latitude || !longitude || !type) {
            return res.status(400).json({ message: 'Please provide name, location, and type' });
        }

        const location = await Location.create({ name, latitude, longitude, type, severity: severity || 'None' });
        res.status(201).json(location);
    } catch (error) {
        res.status(500).json({ message: 'Server error adding location' });
    }
};

module.exports = { getLocations, addLocation };
