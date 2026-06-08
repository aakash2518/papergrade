const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');

// Load env vars manually
const envLocalPath = path.resolve(__dirname, '../.env.local');
let apiKey = '';

try {
    const envContent = fs.readFileSync(envLocalPath, 'utf8');
    const lines = envContent.split('\n');
    for (const line of lines) {
        if (line.startsWith('GEMINI_API_KEY=')) {
            apiKey = line.split('=')[1].replace(/"/g, '').trim();
        }
    }
} catch (err) {
    console.error('Error reading .env.local:', err.message);
    process.exit(1);
}

if (!apiKey) {
    console.error('Missing GEMINI_API_KEY');
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);

async function listModels() {
    try {
        // The SDK doesn't expose listModels directly on the main class in some versions,
        // but we can try to use a model to check, or just check standard models.
        // Actually, let's just try to instantiate a few common ones and see which one doesn't throw immediate config error.
        // Better yet, let's just print the error details if we try to generate with a specific model.

        console.log("Testing model access with key:", apiKey.substring(0, 10) + "...");

        const modelsToTest = ["gemini-pro", "gemini-pro-vision", "gemini-1.0-pro-vision-latest"];

        for (const modelName of modelsToTest) {
            console.log(`\nTesting ${modelName}...`);
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent("Hello?");
                console.log(`SUCCESS: ${modelName} is available.`);
                console.log("Response:", result.response.text());
                return; // Found a working one
            } catch (error) {
                console.log(`FAILED: ${modelName}`);
                console.log("Error:", error.message.split('\n')[0]);
            }
        }
    } catch (error) {
        console.error("Script Error:", error);
    }
}

listModels();
