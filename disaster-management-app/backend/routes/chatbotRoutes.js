const express = require('express');
const router = express.Router();

// Simple mock chatbot response system
const disasterFaqs = [
    { keywords: ['earthquake', 'quake', 'tremor'], response: 'During an earthquake: Drop, Cover, and Hold On. Stay away from glass, windows, outside doors and walls. If you are outside, move away from buildings, streetlights, and utility wires.' },
    { keywords: ['flood', 'water', 'drowning'], response: 'During a flood: Move immediately to higher ground. Do not walk, swim or drive through moving water. Avoid driving into flooded areas; if floodwaters rise around your car, abandon the car and move to higher ground if you can do so safely.' },
    { keywords: ['fire', 'wildfire', 'burn'], response: 'During a fire: Evacuate immediately. Stay low to the ground to avoid smoke inhalation. Do not use elevators. If you are trapped, cover cracks around doors with cloth or tape to keep smoke out.' },
    { keywords: ['sos', 'help', 'emergency'], response: 'If this is a life-threatening emergency, please use the SOS button on the dashboard to alert rescue teams immediately!' }
];

// @desc    Get chatbot response
// @route   POST /api/chatbot
// @access  Public
router.post('/', (req, res) => {
    const { message } = req.body;
    
    if (!message) {
        return res.status(400).json({ reply: 'Please send a message.' });
    }

    const lowerCaseMessage = message.toLowerCase();
    let reply = "I'm a disaster response bot. I can provide guidance on earthquakes, floods, and fires. How can I help you stay safe?";

    for (const faq of disasterFaqs) {
        if (faq.keywords.some(keyword => lowerCaseMessage.includes(keyword))) {
            reply = faq.response;
            break;
        }
    }

    res.json({ reply });
});

module.exports = router;
