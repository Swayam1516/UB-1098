const SosRequest = require('../models/SosRequest');
const Alert = require('../models/Alert');
const Resource = require('../models/Resource');

// @route GET /api/analytics
const getAnalytics = async (req, res) => {
    try {
        const activeSos = await SosRequest.countDocuments({ status: { $ne: 'Resolved' } });
        const totalAlerts = await Alert.countDocuments();
        const resourcesAgg = await Resource.aggregate([{ $group: { _id: null, total: { $sum: '$quantity' } } }]);
        const totalResources = resourcesAgg.length > 0 ? resourcesAgg[0].total : 0;

        res.json({ activeSos, totalAlerts, totalResources });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ message: 'Server error fetching analytics' });
    }
};

module.exports = { getAnalytics };
