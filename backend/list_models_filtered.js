const axios = require('axios');
require('dotenv').config();

async function listModelsFiltered() {
    try {
        const key = process.env.GEMINI_API_KEY;
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
        const res = await axios.get(url);
        console.log('\n--- Filtered Models ---');
        res.data.models
            .filter(m => m.name.includes('flash') || m.name.includes('pro'))
            .forEach(m => console.log(`- ${m.name}`));
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Error:', err.message);
        process.exit(1);
    }
}

listModelsFiltered();
