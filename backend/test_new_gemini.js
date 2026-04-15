const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGemini() {
    try {
        console.log('Testing Gemini API with key:', process.env.GEMINI_API_KEY ? 'Present' : 'Missing');
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = "Hello, tell me a short fact about RedBot Innovations.";
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        console.log('\n--- Gemini Response ---');
        console.log(text);
        console.log('------------------------');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Gemini API Test Failed:', err.message);
        process.exit(1);
    }
}

testGemini();
