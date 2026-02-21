const RescuePersonnel = require('../models/RescuePersonnel');

// @route GET /api/personnel
const getPersonnel = async (req, res) => {
    try {
        const personnel = await RescuePersonnel.find().sort({ isDroneOperator: -1, name: 1 });
        res.json(personnel);
    } catch (error) {
        console.error('Get Personnel Error:', error);
        res.status(500).json({ message: 'Server error fetching personnel' });
    }
};

// @route POST /api/personnel (Admin only)
const addPersonnel = async (req, res) => {
    try {
        const { name, role, contactNumber, unit, isDroneOperator } = req.body;
        if (!name || !role || !contactNumber) {
            return res.status(400).json({ message: 'Name, role, and contact number are required' });
        }
        const member = await RescuePersonnel.create({
            name, role, contactNumber,
            unit: unit || 'General Unit',
            isDroneOperator: isDroneOperator === true || isDroneOperator === 'true'
        });
        res.status(201).json(member);
    } catch (error) {
        console.error('Add Personnel Error:', error);
        res.status(500).json({ message: 'Server error adding personnel' });
    }
};

module.exports = { getPersonnel, addPersonnel };
