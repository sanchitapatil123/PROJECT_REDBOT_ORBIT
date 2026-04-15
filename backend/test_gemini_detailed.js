const axios = require('axios');

async function testGeminiDetailed() {
    const key = 'AIzaSyBsMjRfPmgbXOQhuzKTyAkkRoqYSOhcIik';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;

    try {
        const res = await axios.post(url, { contents: [{ parts: [{ text: "Hello" }] }] });
        console.log("Worked:", res.data);
    } catch (err) {
        console.log("DETAILED ERROR:", JSON.stringify(err.response?.data, null, 2));
    }
}
testGeminiDetailed();
