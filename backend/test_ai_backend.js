const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: './backend/.env' });

async function test() {
    try {
        console.log("Key exists?", !!process.env.GEMINI_API_KEY);
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Hello!");
        console.log("Response:", await result.response.text());
        process.exit(0);
    } catch(err) {
        console.error("AI Error:", err);
        process.exit(1);
    }
}
test();
