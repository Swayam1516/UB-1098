const Report = require('../models/Report');

// @route POST /api/reports
const submitReport = async (req, res) => {
    try {
        const { type, description, latitude, longitude, media_url } = req.body;

        if (!type || !description) {
            return res.status(400).json({ message: 'Type and description are required' });
        }

        const report = await Report.create({
            user: req.user.id,
            type, description, latitude, longitude, media_url
        });

        res.status(201).json({ message: 'Report submitted successfully', report });
    } catch (error) {
        res.status(500).json({ message: 'Server error submitting report' });
    }
};

// @route GET /api/reports
const getReports = async (req, res) => {
    try {
        const reports = await Report.find().populate('user', 'name').sort({ createdAt: -1 });
        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching reports' });
    }
};

module.exports = { submitReport, getReports };
