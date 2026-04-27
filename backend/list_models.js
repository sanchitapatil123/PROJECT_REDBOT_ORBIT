require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // The SDK doesn't have a direct listModels but we can try to find how to do it or just try 'gemini-1.5-flash-latest'
        console.log("Testing gemini-1.5-flash-latest...");
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
        const result = await model.generateContent("Hi");
        console.log("SUCCESS with -latest!");
        console.log(result.response.text());
    } catch (err) {
        console.error("FAILED with -latest:", err.message);
        
        console.log("\nTesting gemini-1.0-pro...");
        try {
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-1.0-pro" });
            const result = await model.generateContent("Hi");
            console.log("SUCCESS with 1.0-pro!");
            console.log(result.response.text());
        } catch (err2) {
            console.error("FAILED with 1.0-pro:", err2.message);
        }
    }
}

listModels();
