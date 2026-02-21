const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    severity: { type: String, enum: ['Low', 'Moderate', 'High', 'Critical'], default: 'Moderate' },
    latitude: { type: Number },
    longitude: { type: Number },
    radius_km: { type: Number, default: 10 },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Alert', AlertSchema);
