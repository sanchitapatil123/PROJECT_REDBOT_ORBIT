const axios = require('axios');
require('dotenv').config();

async function listModelsDirect() {
    try {
        const key = process.env.GEMINI_API_KEY;
        console.log(`Testing with key: ${key.substring(0, 5)}...`);
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
        const res = await axios.get(url);
        console.log('\n--- Supported Models ---');
        res.data.models.forEach(m => console.log(`- ${m.name}`));
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Error listing models:', err.response?.data || err.message);
        process.exit(1);
    }
}

listModelsDirect();
