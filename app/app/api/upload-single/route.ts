import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { v4 as uuidv4 } from 'uuid';

/**
 * API Route: Upload Single File
 * 
 * Uploads a single file to Supabase storage.
 * Used by Mode D to upload files one at a time to avoid 10MB body limit.
 */
export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();

        const supabase = createAdminClient();

        const providedUserId = formData.get('userId') as string;
        const userId = providedUserId || 'anon_user';
        const taskId = formData.get('taskId') as string;
        const key = formData.get('key') as string;
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        if (!taskId || !key) {
            return NextResponse.json({ error: 'Missing taskId or key' }, { status: 400 });
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${key}_${uuidv4()}.${fileExt}`;
        const filePath = `${userId}/${taskId}/${fileName}`;

        console.log(`Uploading single file: ${key} -> ${filePath}`);

        const { data, error } = await supabase
            .storage
            .from('uploads')
            .upload(filePath, file);

        if (error) {
            console.error(`Upload error for ${key}:`, error);
            throw error;
        }

        console.log(`Uploaded ${key} successfully: ${filePath}`);

        return NextResponse.json({
            status: 'success',
            filePath,
            key
        });

    } catch (error: any) {
        console.error('SINGLE UPLOAD ERROR:', error);
        return NextResponse.json({
            error: error.message || 'Upload failed',
        }, { status: 500 });
    }
}
