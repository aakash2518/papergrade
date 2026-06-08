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
} catch (err) { console.error(err); }

if (!apiKey) { console.error('No API Key'); process.exit(1); }

const genAI = new GoogleGenerativeAI(apiKey);

// A tiny 1x1 transparent GIF base64
const base64Image = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

async function testModel(modelName) {
    console.log(`Testing Vision on: ${modelName}`);
    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent([
            "What is this image?",
            {
                inlineData: {
                    data: base64Image,
                    mimeType: "image/gif"
                }
            }
        ]);
        console.log(`SUCCESS: ${modelName} processed the image.`);
        return true;
    } catch (error) {
        const msg = error.message || String(error);
        // Log only first 200 chars to avoid buffer limits
        console.log(`FAILED: ${modelName}`);
        console.log(`Error: ${msg.substring(0, 200)}...`);
        return false;
    }
}

async function run() {
    // Models to test
    const candidates = [
        "gemini-1.5-flash",
        "gemini-1.5-flash-001",
        "gemini-1.5-flash-002",
        "gemini-1.5-pro",
        "gemini-1.5-pro-001",
        "gemini-1.5-pro-002",
        "gemini-2.0-flash-exp",
        "gemini-exp-1206",
        "gemini-2.5-flash-image",
        "gemini-2.5-flash-image-preview",
        "gemini-pro-vision"
    ];

    for (const m of candidates) {
        const works = await testModel(m);
        if (works) {
            console.log(`\n>>> RECOMMENDED: Use ${m} <<<`);
            break;
        }
    }
}

run();
