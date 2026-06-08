import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();

        // Use Admin Client to bypass RLS
        const supabase = createAdminClient();

        // Workaround: Since we have a Firebase/Supabase mismatch, we accept userId from the client.
        // In a strict environment, we'd verify a Firebase ID token here.
        const providedUserId = formData.get('userId') as string;

        const userId = providedUserId || 'anon_user';

        const mode = formData.get('mode') as string;

        // Let's try to get files based on mode
        const files: { file: File, key: string }[] = [];

        if (mode === 'A' || mode === 'C') {
            const file = formData.get('file') as File;
            if (file) files.push({ file, key: 'main' });
        } else if (mode === 'B') {
            const qp = formData.get('qpFile') as File;
            const ak = formData.get('akFile') as File;
            if (qp) files.push({ file: qp, key: 'qp' });
            if (ak) files.push({ file: ak, key: 'ak' });
        } else if (mode === 'D') {
            // Mode D: Full evaluation with QP, Answer Key, and Student Answer Sheet
            const qp = formData.get('qpFile') as File;
            const ak = formData.get('akFile') as File;
            const student = formData.get('studentFile') as File;
            if (qp) files.push({ file: qp, key: 'qpFile' });
            if (ak) files.push({ file: ak, key: 'akFile' });
            if (student) files.push({ file: student, key: 'studentFile' });
        }

        if (files.length === 0) {
            return NextResponse.json({ error: 'No files provided' }, { status: 400 });
        }

        const taskId = uuidv4();

        const uploadedUrls: Record<string, string> = {};

        for (const { file, key } of files) {
            const fileExt = file.name.split('.').pop();
            const fileName = `${key}_${uuidv4()}.${fileExt}`;
            const filePath = `${userId}/${taskId}/${fileName}`;

            console.log(`Uploading ${key}: ${filePath}`);

            const { data, error } = await supabase
                .storage
                .from('uploads')
                .upload(filePath, file);

            if (error) {
                console.error(`Upload error for ${key}:`, error);
                throw error;
            }

            console.log(`Uploaded ${key} successfully`);

            // Store path for backend processing (Private Bucket support)
            uploadedUrls[key] = filePath;
        }

        return NextResponse.json({
            status: 'success',
            mode,
            taskId,
            filePaths: uploadedUrls
        });

    } catch (error: any) {
        console.error('SERVER UPLOAD ERROR:', error);
        console.error('Stack:', error.stack);
        return NextResponse.json({
            error: error.message || 'Upload failed',
            details: JSON.stringify(error)
        }, { status: 500 });
    }
}
