import { NextRequest, NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebaseAdmin';
import { createAdminClient } from '@/utils/supabase/admin';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
        }

        // Fetch evaluations from Firestore
        const db = getAdminFirestore();
        const snapshot = await db.collection('evaluations')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();

        const evaluations = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                taskId: data.taskId,
                mode: data.mode,
                createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                pdfPath: data.pdfPath || null,
                isMock: data.result?.isMock || false,
                summary: data.result?.summary || data.result?.evaluation?.[0]?.remark || 'No summary available'
            };
        });

        // Generate signed URLs for PDFs
        const supabase = createAdminClient();
        const evaluationsWithUrls = await Promise.all(
            evaluations.map(async (evaluation) => {
                if (evaluation.pdfPath) {
                    const { data } = await supabase.storage
                        .from('uploads')
                        .createSignedUrl(evaluation.pdfPath, 3600);
                    return { ...evaluation, pdfUrl: data?.signedUrl || null };
                }
                return { ...evaluation, pdfUrl: null };
            })
        );

        return NextResponse.json({ evaluations: evaluationsWithUrls });

    } catch (error: any) {
        console.error('History API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
