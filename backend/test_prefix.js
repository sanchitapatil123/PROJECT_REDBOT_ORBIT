const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testWithPrefix() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // Trying with models/ prefix
        const model = genAI.getGenerativeModel({ model: "models/gemini-1.5-flash" });

        const result = await model.generateContent("Hi");
        console.log("Response:", result.response.text());
        process.exit(0);
    } catch (err) {
        console.log('\n--- ERROR ---');
        console.log(err.message);
        process.exit(1);
    }
}

testWithPrefix();
