const mongoose = require('mongoose');

const IncidentReportSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, required: true },
    location_address: { type: String, default: 'Unknown Location' },
    mediaUrl: { type: String, default: null },
    mediaType: { type: String, enum: ['image', 'video', 'none'], default: 'none' },
    category: { 
        type: String, 
        enum: ['Flood', 'Fire', 'Earthquake', 'Accident', 'Medical', 'Other'], 
        default: 'Other' 
    }
}, { timestamps: true });

module.exports = mongoose.model('IncidentReport', IncidentReportSchema);
