const axios = require('axios');

async function testApi() {
    console.log("Testing RedBot Orbit API...");
    try {
        const health = await axios.get('http://localhost:5000/api/health');
        console.log("Health Check:", health.data);
        
        // Note: Real testing would require a JWT token. 
        // We'll rely on the server running correctly for now.
    } catch (err) {
        console.error("API Test Failed:", err.message);
    }
}

// testApi(); // Uncomment to run if server is up
