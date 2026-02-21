const SosRequest = require('../models/SosRequest');
const User = require('../models/User');

// @route POST /api/sos
const triggerSOS = async (req, res) => {
    try {
        const { latitude, longitude } = req.body;

        if (!latitude || !longitude) {
            return res.status(400).json({ message: 'Please provide latitude and longitude' });
        }

        const sos = await SosRequest.create({
            user: req.user.id,
            latitude,
            longitude,
            status: 'Pending'
        });

        // Phase 2: Volunteer Matching Algorithm (Geospatial search)
        // Find volunteers within 10 km (radius converted to radians for MongoDB: ~10/6378.1)
        const nearbyVolunteers = await User.find({
            role: { $in: ['Volunteer', 'Rescue Team'] },
            location: {
                $geoWithin: {
                    $centerSphere: [[longitude, latitude], 10 / 6378.1]
                }
            }
        });

        // Notify general room
        req.io.to('sos_alerts').emit('new_sos', sos);
        
        // Match response data
        res.status(201).json({
            sos,
            matchedVolunteersCount: nearbyVolunteers.length,
            message: `SOS Triggered! Notified ${nearbyVolunteers.length} nearby volunteers.`
        });
    } catch (error) {
        console.error('SOS Error:', error);
        res.status(500).json({ message: 'Server error triggering SOS' });
    }
};

// @route GET /api/sos
const getSOSRequests = async (req, res) => {
    try {
        const requests = await SosRequest.find()
            .populate('user', 'name email')
            .populate('assigned_to', 'name')
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching SOS requests' });
    }
};

// @route PUT /api/sos/:id
const updateSOSStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const updates = { status, assigned_to: req.user.id };

        if (status === 'Resolved') {
            updates.resolved_at = new Date();
        }

        const sos = await SosRequest.findByIdAndUpdate(req.params.id, updates, { new: true });
        req.io.to('sos_alerts').emit('sos_updated', { id: sos._id, status });

        res.json({ message: 'SOS status updated', sos });
    } catch (error) {
        res.status(500).json({ message: 'Server error updating SOS' });
    }
};

module.exports = { triggerSOS, getSOSRequests, updateSOSStatus };
