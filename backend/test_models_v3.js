require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini2() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // Try gemini-2.0-flash or gemini-1.5-flash-8b
        const models = ["gemini-2.0-flash", "gemini-2.0-flash-exp", "gemini-1.5-flash-8b", "gemini-1.5-flash"];
        
        for (const modelName of models) {
            console.log(`Testing model: ${modelName}...`);
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent("Hi");
                console.log(`SUCCESS with ${modelName}:`, result.response.text());
                break; // Stop if one works
            } catch (err) {
                console.error(`FAILED with ${modelName}:`, err.message);
            }
        }
    } catch (err) {
        console.error("Critical Error:", err.message);
    }
}

testGemini2();
