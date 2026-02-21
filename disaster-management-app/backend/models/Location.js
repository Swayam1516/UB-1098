const mongoose = require('mongoose');

const LocationSchema = new mongoose.Schema({
    name: { type: String },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    type: { type: String, enum: ['Affected Area', 'Relief Camp', 'Safe Zone', 'Danger Zone'], required: true },
    severity: { type: String, enum: ['None', 'Low', 'Moderate', 'High', 'Critical'], default: 'None' }
}, { timestamps: true });

module.exports = mongoose.model('Location', LocationSchema);
