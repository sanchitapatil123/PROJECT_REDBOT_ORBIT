require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
    console.log("Checking GEMINI_API_KEY...");
    if (!process.env.GEMINI_API_KEY) {
        console.error("ERROR: GEMINI_API_KEY is missing in .env");
        return;
    }
    console.log("Key found. Initializing GenAI...");

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        console.log("Sending test prompt to gemini-1.5-flash...");
        const result = await model.generateContent("Hello, are you operational?");
        const response = await result.response;
        console.log("SUCCESS! Response:", response.text());
    } catch (err) {
        console.error("FAILED to connect to Gemini:");
        console.error("Error Name:", err.name);
        console.error("Error Message:", err.message);
        if (err.response) {
            console.error("Response Status:", err.response.status);
            console.error("Response Data:", err.response.data);
        }
        
        console.log("\nTrying fallback model: gemini-pro...");
        try {
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-pro" });
            const result = await model.generateContent("Hello, are you operational?");
            const response = await result.response;
            console.log("SUCCESS with gemini-pro! Response:", response.text());
        } catch (err2) {
            console.error("FAILED with gemini-pro too.");
            console.error(err2.message);
        }
    }
}

testGemini();
