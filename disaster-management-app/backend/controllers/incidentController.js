const IncidentReport = require('../models/IncidentReport');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Use disk storage - saves files to /uploads with unique names
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueSuffix + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit for videos
    fileFilter: (req, file, cb) => {
        const allowed = /image\/(jpeg|png|gif|webp)|video\/(mp4|webm|ogg|mpeg|quicktime|x-msvideo|x-matroska)/;
        if (allowed.test(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image and video files are allowed'));
        }
    }
});

// @route GET /api/incidents
const getReports = async (req, res) => {
    try {
        const reports = await IncidentReport.find()
            .populate('user', 'name role')
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(reports);
    } catch (error) {
        console.error('Get Reports Error:', error);
        res.status(500).json({ message: 'Server error fetching reports' });
    }
};

// @route POST /api/incidents
const createReport = async (req, res) => {
    try {
        const { description, location_address, category } = req.body;

        if (!description) {
            return res.status(400).json({ message: 'Description is required' });
        }

        let mediaUrl = null;
        let mediaType = 'none';

        // If a file was uploaded, build its public URL
        if (req.file) {
            const fileType = req.file.mimetype;
            mediaType = fileType.startsWith('video') ? 'video' : 'image';
            // Build URL so frontend can access: http://localhost:5000/uploads/<filename>
            mediaUrl = `/uploads/${req.file.filename}`;
        }

        const report = await IncidentReport.create({
            user: req.user.id,
            description,
            location_address: location_address || 'Unknown Location',
            category: category || 'Other',
            mediaUrl,
            mediaType
        });

        const populated = await report.populate('user', 'name role');

        // Emit to socket so live feed updates in real-time
        if (req.io) {
            req.io.emit('new_incident', populated);
        }

        res.status(201).json(populated);
    } catch (error) {
        console.error('Create Report Error:', error);
        res.status(500).json({ message: 'Server error creating report' });
    }
};

module.exports = { getReports, createReport, upload };
