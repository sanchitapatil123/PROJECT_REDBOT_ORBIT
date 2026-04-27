require('dotenv').config();
const axios = require('axios');

async function testDirectFetch() {
    const key = process.env.GEMINI_API_KEY;
    // Try v1 instead of v1beta
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${key}`;

    console.log("Testing direct REST API v1...");
    try {
        const res = await axios.post(url, {
            contents: [{ parts: [{ text: "Hello" }] }]
        });
        console.log("SUCCESS v1:", res.data?.candidates?.[0]?.content?.parts?.[0]?.text);
    } catch (err) {
        console.error("FAILED v1:", err.response?.status, err.response?.data?.error?.message);
        
        console.log("\nTesting direct REST API v1beta...");
        const urlBeta = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
        try {
            const res = await axios.post(urlBeta, {
                contents: [{ parts: [{ text: "Hello" }] }]
            });
            console.log("SUCCESS v1beta:", res.data?.candidates?.[0]?.content?.parts?.[0]?.text);
        } catch (err2) {
            console.error("FAILED v1beta:", err2.response?.status, err2.response?.data?.error?.message);
        }
    }
}

testDirectFetch();
