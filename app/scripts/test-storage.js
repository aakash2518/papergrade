const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load env vars manually since we are running isolated
const envLocalPath = path.resolve(__dirname, '../.env.local');
let supabaseUrl = '';
let supabaseKey = '';

try {
    const envContent = fs.readFileSync(envLocalPath, 'utf8');
    const lines = envContent.split('\n');
    for (const line of lines) {
        if (line.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) {
            supabaseUrl = line.split('=')[1].replace(/"/g, '').trim();
        }
        if (line.startsWith('NEXT_PUBLIC_SUPABASE_ANON_KEY=')) {
            supabaseKey = line.split('=')[1].replace(/"/g, '').trim();
        }
    }
} catch (err) {
    console.error('Error reading .env.local:', err.message);
    process.exit(1);
}

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing env vars. URL:', !!supabaseUrl, 'Key:', !!supabaseKey);
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testStorage() {
    console.log('Testing connection to:', supabaseUrl);

    // 1. List buckets
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
        console.error('FAILED to list buckets:', listError);
    } else {
        console.log('Buckets:', buckets.map(b => b.name));
        const hasUploads = buckets.some(b => b.name === 'uploads');
        if (!hasUploads) {
            console.error('CRITICAL: "uploads" bucket DOES NOT EXIST.');
        } else {
            console.log('SUCCESS: "uploads" bucket exists.');
        }
    }

    // 2. Try upload
    console.log('Attempting test upload to "uploads/test.txt"...');
    const { data, error } = await supabase.storage
        .from('uploads')
        .upload('test.txt', 'Hello World', { upsert: true });

    if (error) {
        console.error('UPLOAD FAILED:', error);
    } else {
        console.log('UPLOAD SUCCESS:', data);
    }
}

testStorage();
