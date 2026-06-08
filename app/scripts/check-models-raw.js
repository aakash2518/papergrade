const https = require('https');
const fs = require('fs');
const path = require('path');

// Load env vars manually
const envLocalPath = path.resolve(__dirname, '../.env.local');
let apiKey = '';

try {
    const envContent = fs.readFileSync(envLocalPath, 'utf8');
    for (const line of lines = envContent.split('\n')) {
        if (line.startsWith('GEMINI_API_KEY=')) {
            apiKey = line.split('=')[1].replace(/"/g, '').trim();
        }
    }
} catch (err) { console.error(err); }

if (!apiKey) { console.error('No API Key'); process.exit(1); }

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.models) {
                console.log("AVAILABLE MODELS:");
                json.models.forEach(m => console.log(`- ${m.name}`));
            } else {
                console.log("NO MODELS FOUND. Response:", data);
            }
        } catch (e) {
            console.log("Error parsing response:", data);
        }
    });
}).on('error', (err) => {
    console.error("Error:", err.message);
});
