const axios = require('axios');

// @route GET /api/weather
const getWeather = async (req, res) => {
    try {
        const { lat, lon } = req.query;

        // Default to Delhi coordinates if none provided
        const latitude = lat || 28.6139;
        const longitude = lon || 77.2090;

        // Note: In production you would use a real OpenWeather API key stored in .env
        // We will mock this data to simulate the widget since we don't have an active user API key.
        const mockWeatherData = {
            weather: [{ main: "Thunderstorm", description: "heavy thunderstorm", icon: "11d" }],
            main: { temp: 29.5, humidity: 85, pressure: 1005 },
            wind: { speed: 12.5 },
            name: "New Delhi",
            sys: { country: "IN" }
        };

        res.json(mockWeatherData);

    } catch (error) {
        console.error('Weather error:', error);
        res.status(500).json({ message: 'Server error fetching live weather' });
    }
};

module.exports = { getWeather };
