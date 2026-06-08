import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const path = searchParams.get('path');

        if (!path) {
            return NextResponse.json({ error: 'Missing path' }, { status: 400 });
        }

        // If it's already a full URL, just return it
        if (path.startsWith('http')) {
            return NextResponse.json({ signedUrl: path });
        }

        const supabase = createAdminClient();

        // Try to create a signed URL
        const { data, error } = await supabase
            .storage
            .from('uploads')
            .createSignedUrl(path, 3600); // 1 hour expiry

        if (error) {
            throw error;
        }

        return NextResponse.json({
            signedUrl: data.signedUrl
        });

    } catch (error: any) {
        return NextResponse.json({
            error: error.message || 'Failed to get signed URL'
        }, { status: 500 });
    }
}
