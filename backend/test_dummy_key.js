const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testDummy() {
    try {
        const genAI = new GoogleGenerativeAI('AIzaSyDummyApiKeyThatIsDefinitelyFake123');
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Hello");
        console.log("SUCCESS");
    } catch (err) {
        console.error("DUMMY KEY ERROR:", err.message);
    }
}
testDummy();
