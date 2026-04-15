const axios = require('axios');
require('dotenv').config();

async function testGemini() {
    try {
        const key = process.env.GEMINI_API_KEY;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
        console.log("Testing URL:", url);
        
        const res = await axios.post(url, {
            contents: [{ parts: [{ text: "Hello" }] }]
        });
        
        console.log("SUCCESS:", res.data?.candidates?.[0]?.content?.parts?.[0]?.text);
    } catch (err) {
        console.error("ERROR DATA:", err.response?.data);
        console.error("ERROR MESSAGE:", err.message);
    }
}
testGemini();
