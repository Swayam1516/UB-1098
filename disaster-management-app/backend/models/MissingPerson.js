const mongoose = require('mongoose');

const MissingPersonSchema = new mongoose.Schema({
    name: { type: String, required: true },
    age: { type: Number },
    lastSeenLocation: { type: String, required: true },
    description: { type: String },
    photoUrl: { type: String, default: null },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['Active', 'Found', 'Closed'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('MissingPerson', MissingPersonSchema);
