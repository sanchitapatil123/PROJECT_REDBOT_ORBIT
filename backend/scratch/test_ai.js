const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function test() {
    try {
        // Try passing apiVersion in the constructor (if supported)
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // In some versions, you might need to use a different way to set v1
        // But let's try the most common one: gemini-pro which is usually v1
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        // Some libraries allow:
        // const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }, { apiVersion: 'v1' });
        
        const result = await model.generateContent("Say hello!");
        console.log("Response:", result.response.text());
    } catch (err) {
        console.error("AI Test Error:", err.message);
    }
}

test();
