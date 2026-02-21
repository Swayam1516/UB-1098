const mongoose = require('mongoose');

const RescuePersonnelSchema = new mongoose.Schema({
    name: { type: String, required: true },
    role: { type: String, enum: ['Rescue Team', 'Drone Operator', 'Medical', 'Logistics', 'Commander'], required: true },
    contactNumber: { type: String, required: true },
    unit: { type: String, default: 'General Unit' },
    isDroneOperator: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('RescuePersonnel', RescuePersonnelSchema);
