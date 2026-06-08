const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');

const envLocalPath = path.resolve(__dirname, '../.env.local');
let apiKey = '';
try {
    const envContent = fs.readFileSync(envLocalPath, 'utf8');
    for (const line of lines = envContent.split('\n')) {
        if (line.startsWith('GEMINI_API_KEY=')) {
            apiKey = line.split('=')[1].replace(/"/g, '').trim();
        }
    }
} catch (err) { }

console.log("Testing gemini-1.5-flash-8b...");
const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-8b" });

async function run() {
    try {
        const result = await model.generateContent("Hello?");
        console.log("SUCCESS: gemini-1.5-flash-8b works!");
        console.log(result.response.text());
    } catch (error) {
        console.log("FAILED.");
        console.log(error.message.substring(0, 300));
    }
}
run();
