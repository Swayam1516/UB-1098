const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: { type: String, enum: ['Damage', 'Missing Person', 'Hazard', 'Other'], required: true },
    description: { type: String, required: true },
    latitude: { type: Number },
    longitude: { type: Number },
    media_url: { type: String },
    is_verified: { type: Boolean, default: false },
    verified_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Report', ReportSchema);
