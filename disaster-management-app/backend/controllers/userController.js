const User = require('../models/User');

// @route PUT /api/users/location
// @desc  Update user's live location
const updateLocation = async (req, res) => {
    try {
        const { latitude, longitude } = req.body;
        
        if (latitude === undefined || longitude === undefined) {
            return res.status(400).json({ message: 'Latitude and longitude are required' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.location = {
            type: 'Point',
            coordinates: [longitude, latitude]
        };

        await user.save();
        
        // Optionally emit to socket or respond
        res.json({ message: 'Location updated successfully' });
    } catch (error) {
        console.error('Update Location Error:', error);
        res.status(500).json({ message: 'Server error updating location' });
    }
};

// @route GET /api/users/citizens/locations
// @desc  Get all citizen locations for Rescue Teams/Admins
const getCitizenLocations = async (req, res) => {
    try {
        // Find users with role Citizen who have a valid location and privacy enabled
        const citizens = await User.find({
            role: 'Citizen',
            locationSharingEnabled: true,
            'location.coordinates': { $not: { $size: 0 }, $ne: [0, 0] }
        }).select('-password');

        res.json(citizens);
    } catch (error) {
        console.error('Get Citizen Locations Error:', error);
        res.status(500).json({ message: 'Server error retrieving citizen locations' });
    }
};
// @route PUT /api/users/privacy
// @desc  Toggle citizen location sharing
const togglePrivacy = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.locationSharingEnabled = !user.locationSharingEnabled;
        await user.save();
        
        res.json({ 
            message: 'Privacy settings updated', 
            locationSharingEnabled: user.locationSharingEnabled 
        });
    } catch (error) {
        console.error('Toggle Privacy Error:', error);
        res.status(500).json({ message: 'Server error updating privacy settings' });
    }
};

module.exports = { updateLocation, getCitizenLocations, togglePrivacy };
