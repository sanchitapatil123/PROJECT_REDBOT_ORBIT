const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function listModels() {
    try {
        console.log('Listing available models for key:', process.env.GEMINI_API_KEY ? 'Present' : 'Missing');
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        
        // This is a guess at how to list models if it fails, normally we just try one
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("test");
        console.log("Success with gemini-1.5-flash");
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Error:', err.message);
        console.log('\nTrying gemini-pro...');
        try {
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-pro" });
            const result = await model.generateContent("test");
            console.log("Success with gemini-pro");
            process.exit(0);
        } catch (err2) {
             console.error('\n❌ Error with gemini-pro:', err2.message);
             process.exit(1);
        }
    }
}

listModels();
