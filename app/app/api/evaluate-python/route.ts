import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';

/**
 * API Route: Python Evaluation (Mode D)
 * 
 * This endpoint handles the full Python-based evaluation workflow:
 * 1. Downloads files from Supabase to local storage
 * 2. Calls the Python Flask evaluation server
 * 3. Python server runs Gemini AI evaluation and generates PDF report
 * 4. Uploads PDF to Supabase and returns the URL
 */

const PYTHON_EVAL_SERVER = process.env.PYTHON_EVAL_SERVER_URL || 'http://localhost:5000';

export async function POST(req: NextRequest) {
    try {
        const { taskId, filePaths, userId } = await req.json();

        if (!taskId || !filePaths) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Validate we have all three files
        if (!filePaths.qpFile || !filePaths.akFile || !filePaths.studentFile) {
            return NextResponse.json({
                error: 'Missing required files. Need: Question Paper, Answer Key, and Student File'
            }, { status: 400 });
        }

        const supabase = createAdminClient();

        // Get signed URLs for the files (bucket is private)
        const getSignedUrl = async (path: string): Promise<string> => {
            const { data, error } = await supabase.storage.from('uploads').createSignedUrl(path, 3600); // 1 hour expiry
            if (error || !data?.signedUrl) {
                console.error(`Failed to get signed URL for ${path}:`, error);
                throw new Error(`Failed to get signed URL for ${path}`);
            }
            return data.signedUrl;
        };

        const qpUrl = await getSignedUrl(filePaths.qpFile);
        const akUrl = await getSignedUrl(filePaths.akFile);
        const studentUrl = await getSignedUrl(filePaths.studentFile);

        console.log('Starting Python evaluation with signed URLs:', {
            qp: qpUrl.substring(0, 80) + '...',
            ak: akUrl.substring(0, 80) + '...',
            student: studentUrl.substring(0, 80) + '...'
        });

        // Call Python evaluation server
        const evalResponse = await fetch(`${PYTHON_EVAL_SERVER}/evaluate-direct`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                taskId,
                questionPaperUrl: qpUrl,
                answerKeyUrl: akUrl,
                studentAnswerUrl: studentUrl,
                userId
            }),
            signal: AbortSignal.timeout(300000), // 5 minute timeout for evaluation
        });

        if (!evalResponse.ok) {
            const errorData = await evalResponse.json().catch(() => ({}));
            console.error('Python evaluation failed:', errorData);
            return NextResponse.json({
                error: errorData.error || 'Python evaluation failed',
                status: 'error'
            }, { status: 500 });
        }

        const evalResult = await evalResponse.json();

        console.log('Python evaluation complete:', evalResult);

        return NextResponse.json({
            status: 'success',
            pdfUrl: evalResult.report_url || evalResult.pdf_url,
            score: evalResult.score,
            maxScore: evalResult.max_score,
            summary: evalResult.summary
        });

    } catch (error: any) {
        console.error('Error in Python evaluation:', error);

        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            return NextResponse.json({
                error: 'Evaluation timed out. The process may still be running.',
                status: 'timeout'
            }, { status: 504 });
        }

        return NextResponse.json({
            error: error.message || 'Evaluation failed',
            status: 'error'
        }, { status: 500 });
    }
}
