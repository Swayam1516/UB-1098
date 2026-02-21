const Resource = require('../models/Resource');

// @route GET /api/resources
const getResources = async (req, res) => {
    try {
        const { lat, lng } = req.query;
        let query = {};
        
        // Phase 5: Geofencing
        if (lat && lng) {
            query.location = {
                $near: {
                    $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
                    $maxDistance: 10000 // 10km radius
                }
            };
        }

        const resources = await Resource.find(query).sort({ type: 1 });
        res.json(resources);
    } catch (error) {
        console.error('Fetch Resources Error:', error);
        res.status(500).json({ message: 'Server error fetching resources' });
    }
};

// @route POST /api/resources
const manageResource = async (req, res) => {
    try {
        const { name, type, quantity, unit, status, latitude, longitude } = req.body;

        if (!name || !type || quantity === undefined || !unit) {
            return res.status(400).json({ message: 'Missing required resource fields' });
        }

        let locData = { type: 'Point', coordinates: [0, 0] };
        if (latitude !== undefined && longitude !== undefined) {
             locData.coordinates = [parseFloat(longitude), parseFloat(latitude)];
        }

        // Check if resource exists at exact name
        const existing = await Resource.findOne({ name });

        if (existing) {
            existing.quantity += parseInt(quantity);
            if (latitude !== undefined) existing.location = locData;
            if (status) existing.status = status;
            await existing.save();
            return res.json({ message: 'Resource inventory updated', resource: existing });
        } else {
            const resource = await Resource.create({ 
                name, type, quantity, unit, status: status || 'In Stock', location: locData 
            });
            return res.status(201).json({ message: 'New resource added', resource });
        }
    } catch (error) {
        console.error('Resource error:', error);
        res.status(500).json({ message: 'Server error managing resources' });
    }
};

// @route PUT /api/resources/:id
// @desc  Update a resource (Admin/Rescue Team)
const updateResource = async (req, res) => {
    try {
        const { name, type, quantity, unit, status, latitude, longitude } = req.body;
        
        let resource = await Resource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: 'Resource not found' });

        if (name) resource.name = name;
        if (type) resource.type = type;
        if (quantity !== undefined) resource.quantity = quantity;
        if (unit) resource.unit = unit;
        if (status) resource.status = status;
        
        if (latitude !== undefined && longitude !== undefined) {
             resource.location = { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] };
        }

        await resource.save();
        res.json(resource);
    } catch (error) {
        console.error('Update Resource Error:', error);
        res.status(500).json({ message: 'Server error updating resource' });
    }
};

// @route DELETE /api/resources/:id
// @desc  Delete a resource (Admin/Rescue Team)
const deleteResource = async (req, res) => {
    try {
        const resource = await Resource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: 'Resource not found' });

        await resource.deleteOne();
        res.json({ message: 'Resource removed' });
    } catch (error) {
        console.error('Delete Resource Error:', error);
        res.status(500).json({ message: 'Server error deleting resource' });
    }
};

module.exports = { getResources, manageResource, updateResource, deleteResource };
