import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();

        const supabase = createAdminClient();

        const file = formData.get('file') as File;
        const examCode = formData.get('examCode') as string;
        const type = formData.get('type') as string;
        const userId = formData.get('userId') as string;

        if (!file || !examCode || !type) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Convert File to ArrayBuffer then Buffer for Supabase
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const fileExt = file.name.split('.').pop();
        const fileName = `${type}_${uuidv4()}.${fileExt}`;
        const filePath = `exams/${examCode}/${userId || 'teacher'}/${fileName}`;

        const { data, error } = await supabase
            .storage
            .from('uploads')
            .upload(filePath, buffer, {
                contentType: file.type,
                upsert: false
            });

        if (error) {
            throw error;
        }

        // Return the file path - clients will use the signed-url API to get viewable URLs
        return NextResponse.json({
            status: 'success',
            filePath
        });

    } catch (error: any) {
        return NextResponse.json({
            error: error.message || 'Upload failed'
        }, { status: 500 });
    }
}
