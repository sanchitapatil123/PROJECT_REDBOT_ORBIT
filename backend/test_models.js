const axios = require('axios');
require('dotenv').config();

async function testGemini() {
    const key = process.env.GEMINI_API_KEY;
    const models = [
        'gemini-1.5-flash',
        'gemini-1.5-flash-latest',
        'gemini-1.0-pro',
        'gemini-pro'
    ];

    for (const m of models) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`;
            const res = await axios.post(url, { contents: [{ parts: [{ text: "Hello" }] }] });
            console.log(`[SUCCESS] Model ${m} worked!`);
            return;
        } catch (err) {
            console.log(`[FAILED] Model ${m} => ${err.response?.status} ${err.response?.statusText}`);
        }
    }
}
testGemini();
