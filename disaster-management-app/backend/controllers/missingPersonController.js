const MissingPerson = require('../models/MissingPerson');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Use disk storage — save to /uploads with unique filename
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
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        if (/image\//.test(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed for missing person photos'));
        }
    }
});

// @route GET /api/missing (public)
const getMissingPersons = async(req, res) => {
    try {
        let missing;
        try {
            missing = await MissingPerson.find()
                .populate('reportedBy', 'name')
                .sort({ createdAt: -1 });
        } catch (populateErr) {
            console.warn('Populate failed, returning without reporter names:', populateErr.message);
            missing = await MissingPerson.find().sort({ createdAt: -1 });
        }
        res.json(missing);
    } catch (error) {
        console.error('Get Missing Persons Error:', error);
        res.status(500).json({ message: 'Server error fetching missing persons' });
    }
};

// @route POST /api/missing (Rescue Team / Admin)
const reportMissingPerson = async(req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Not authenticated to report missing persons' });
        }

        const { name, age, lastSeenLocation, description } = req.body;
        if (!name || !lastSeenLocation) {
            return res.status(400).json({ message: 'Name and last seen location are required' });
        }

        let photoUrl = null;

        // If photo uploaded, store as local URL
        if (req.file) {
            photoUrl = `/uploads/${req.file.filename}`;
        }

        const reporterId = String(req.user.id || req.user._id);

        const person = await MissingPerson.create({
            name,
            age: age ? parseInt(age) : null,
            lastSeenLocation,
            description,
            photoUrl,
            reportedBy: reporterId
        });

        const populated = await person.populate('reportedBy', 'name');
        res.status(201).json(populated);
    } catch (error) {
        console.error('Report Missing Person Error:', error);
        const msg = error && error.message ? error.message : 'Unknown server error';
        res.status(500).json({ message: 'Server error creating missing person report', error: msg });
    }
};

// @route PUT /api/missing/:id (Rescue Team / Admin)
const updateMissingStatus = async(req, res) => {
    try {
        const { status } = req.body;
        const person = await MissingPerson.findByIdAndUpdate(
            req.params.id, { status }, { new: true }
        );
        if (!person) return res.status(404).json({ message: 'Missing person not found' });
        res.json(person);
    } catch (error) {
        res.status(500).json({ message: 'Server error updating status' });
    }
};

module.exports = { getMissingPersons, reportMissingPerson, updateMissingStatus, upload };