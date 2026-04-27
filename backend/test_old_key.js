const axios = require('axios');

async function testOldKey() {
    const key = 'AIzaSyDmefTXmr3iQQCCqdgqLOxPIPMAlEmBmd8';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite-preview-02-05:generateContent?key=${key}`;

    try {
        const res = await axios.post(url, { contents: [{ parts: [{ text: "Hello" }] }] });
        console.log("OLD KEY WORKED:", res.data?.candidates?.[0]?.content?.parts?.[0]?.text);
    } catch (err) {
        console.log("OLD KEY DETAILED ERROR:", JSON.stringify(err.response?.data, null, 2));
    }
}
testOldKey();
