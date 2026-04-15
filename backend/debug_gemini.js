const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function debugGemini() {
    try {
        console.log('API Key:', process.env.GEMINI_API_KEY);
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const result = await model.generateContent("Hi");
        console.log("Response:", result.response.text());
        process.exit(0);
    } catch (err) {
        console.log('\n--- FULL ERROR ---');
        console.log(err);
        console.log('------------------');
        process.exit(1);
    }
}

debugGemini();
