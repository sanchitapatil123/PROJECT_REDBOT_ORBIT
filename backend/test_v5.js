require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testNewModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const models = ["gemini-1.5-flash-002", "gemini-1.5-pro-002", "gemini-1.5-flash-8b", "gemini-1.0-pro"];
    
    for (const m of models) {
        console.log(`Testing ${m}...`);
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const result = await model.generateContent("Hi");
            console.log(`SUCCESS with ${m}:`, result.response.text());
            return;
        } catch (e) {
            console.log(`FAILED with ${m}:`, e.message);
        }
    }
}
testNewModels();
