import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Trigger Python Evaluation Server
 * 
 * This endpoint triggers the Python Flask evaluation server to run
 * detailed Gemini AI evaluation on exam submissions and generate
 * DOCX/PDF evaluation reports.
 * 
 * The Python server:
 * 1. Downloads question papers and answer sheets from Supabase
 * 2. Runs detailed Gemini AI evaluation
 * 3. Generates professional DOCX/PDF reports
 * 4. Uploads reports to Supabase storage
 * 5. Updates Firestore with evaluation results and report URLs
 */

const PYTHON_EVAL_SERVER = process.env.PYTHON_EVAL_SERVER_URL || 'http://localhost:5000';

export async function POST(req: NextRequest) {
    try {
        const { examId } = await req.json();

        if (!examId) {
            return NextResponse.json({ error: 'Missing examId' }, { status: 400 });
        }

        // Trigger the Python evaluation server
        const response = await fetch(`${PYTHON_EVAL_SERVER}/evaluate/${examId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            // Short timeout since the Python server runs evaluation in background
            signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            return NextResponse.json({
                error: errorData.error || 'Failed to trigger evaluation',
                status: 'error'
            }, { status: response.status });
        }

        const result = await response.json();

        return NextResponse.json({
            status: 'success',
            message: result.message || 'Evaluation started',
            examId: examId
        });

    } catch (error: any) {
        // Handle timeout or connection errors gracefully
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            return NextResponse.json({
                status: 'started',
                message: 'Evaluation triggered (server may be processing)',
                examId: null
            });
        }

        console.error('Error triggering Python evaluation:', error);
        return NextResponse.json({
            error: error.message || 'Failed to connect to evaluation server',
            status: 'error'
        }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    try {
        // Check the health/status of the Python evaluation server
        const response = await fetch(`${PYTHON_EVAL_SERVER}/status`, {
            method: 'GET',
            signal: AbortSignal.timeout(3000),
        });

        if (!response.ok) {
            return NextResponse.json({
                status: 'offline',
                message: 'Evaluation server not responding'
            }, { status: 503 });
        }

        const status = await response.json();

        return NextResponse.json({
            status: 'online',
            isEvaluating: status.is_evaluating || false,
            currentExamId: status.current_exam_id || null,
            stats: status.stats || {}
        });

    } catch (error: any) {
        return NextResponse.json({
            status: 'offline',
            message: 'Evaluation server not reachable'
        }, { status: 503 });
    }
}
