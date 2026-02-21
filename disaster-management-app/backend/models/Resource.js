const mongoose = require('mongoose');

const ResourceSchema = new mongoose.Schema({
    name: { type: String, required: true },
    type: { type: String, enum: ['Food', 'Medicine', 'Shelter', 'Water', 'Other'], required: true },
    quantity: { type: Number, required: true, default: 0 },
    unit: { type: String, required: true },
    location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] } // [lng, lat]
    }
}, { timestamps: true });

ResourceSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Resource', ResourceSchema);
