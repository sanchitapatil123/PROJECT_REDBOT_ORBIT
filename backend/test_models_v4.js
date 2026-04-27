require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listAllModels() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // The listModels method is available on the genAI instance
        // Actually, in the latest SDK it might be different. Let's try to find it.
        console.log("Listing models...");
        // In @google/generative-ai, there is no direct listModels. 
        // It's usually part of the REST API.
        // But we can try common ones like 'gemini-1.5-pro'
        
        const testModels = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-1.0-pro", "gemini-2.0-flash"];
        for (const m of testModels) {
            try {
                const model = genAI.getGenerativeModel({ model: m });
                const res = await model.generateContent("ping");
                console.log(`Model ${m} is ACTIVE:`, res.response.text());
            } catch (e) {
                console.log(`Model ${m} FAILED:`, e.message);
            }
        }

    } catch (err) {
        console.error("Critical Error:", err.message);
    }
}

listAllModels();
