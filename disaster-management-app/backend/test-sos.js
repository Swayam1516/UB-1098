const axios = require('axios');

async function testSOS() {
    try {
        console.log("Registering test user...");
        const regRes = await axios.post('http://localhost:5000/api/auth/register', {
            name: "Test SOS", email: "sos_test@test.com", password: "password", role: "Citizen"
        });
        const token = regRes.data.token;

        console.log("Triggering SOS...");
        const sosRes = await axios.post('http://localhost:5000/api/sos', 
            { latitude: 28.6139, longitude: 77.2090 },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log("SOS Response:", sosRes.data);
    } catch(err) {
        if(err.response) {
            console.error("SOS API Error:", err.response.data);
        } else {
            console.error("Server Crashed or connection refused:", err.message);
        }
    }
}
testSOS();
