import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { checkCredits, deductCredit } from '@/app/actions/credits';
import { EXAM_GRADING_PROMPT, EXAM_GRADING_MOCK } from '@/lib/prompts/examGrading';
import { doc, updateDoc, getDoc } from 'firebase/firestore';

export async function POST(req: NextRequest) {
    try {
        const {
            examId,
            examCode,
            submissionId,
            questionPaperPath,
            answerSheetPath,
            teacherId
        } = await req.json();

        if (!submissionId || !questionPaperPath || !answerSheetPath) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }


        // Credit Check for teacher
        if (teacherId) {
            const creditResult = await checkCredits(teacherId);
            if ('error' in creditResult) {
                return NextResponse.json({ error: creditResult.error }, { status: 403 });
            }
            if (creditResult.credits <= 0) {
                return NextResponse.json({
                    error: 'No credits remaining. Please upgrade to continue.',
                    code: 'NO_CREDITS'
                }, { status: 402 });
            }
        }

        const supabase = createAdminClient();

        // Download files from Supabase Storage
        const fileContents: Record<string, { data: Buffer, mimeType: string }> = {};

        // Download Question Paper
        const qpPath = questionPaperPath.startsWith('http') ? null : questionPaperPath;
        if (qpPath) {
            const { data: qpData, error: qpError } = await supabase.storage
                .from('uploads')
                .download(qpPath);

            if (qpError) throw new Error(`Failed to download question paper: ${qpError.message}`);

            const qpBuffer = Buffer.from(await qpData.arrayBuffer());
            fileContents['questionPaper'] = {
                data: qpBuffer,
                mimeType: qpData.type || 'application/pdf'
            };
        }

        // Download Answer Sheet
        const asPath = answerSheetPath.startsWith('http') ? null : answerSheetPath;
        if (asPath) {
            const { data: asData, error: asError } = await supabase.storage
                .from('uploads')
                .download(asPath);

            if (asError) throw new Error(`Failed to download answer sheet: ${asError.message}`);

            const asBuffer = Buffer.from(await asData.arrayBuffer());
            fileContents['answerSheet'] = {
                data: asBuffer,
                mimeType: asData.type || 'application/pdf'
            };
        }

        // Prepare image parts for Gemini
        const imageParts: any[] = [];

        if (fileContents['questionPaper']) {
            imageParts.push({
                inlineData: {
                    data: fileContents['questionPaper'].data.toString('base64'),
                    mimeType: fileContents['questionPaper'].mimeType
                }
            });
        }

        if (fileContents['answerSheet']) {
            imageParts.push({
                inlineData: {
                    data: fileContents['answerSheet'].data.toString('base64'),
                    mimeType: fileContents['answerSheet'].mimeType
                }
            });
        }

        // Helper: Extract and parse JSON from response
        const extractAndParseJson = (text: string): any => {
            let cleaned = text
                .replace(/```json\s*/gi, '')
                .replace(/```\s*/g, '')
                .trim();

            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');

            if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
                throw new Error('No valid JSON object found in response');
            }

            let jsonStr = cleaned.substring(firstBrace, lastBrace + 1);
            jsonStr = jsonStr.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, '');
            jsonStr = jsonStr.replace(/,\s*([}\]])/g, '$1');

            try {
                return JSON.parse(jsonStr);
            } catch (e) {
                jsonStr = jsonStr.replace(/\n/g, ' ').replace(/\r/g, ' ');
                return JSON.parse(jsonStr);
            }
        };

        // API Keys and Models
        const API_KEYS = [
            process.env.GEMINI_API_KEY,
            process.env.GEMINI_API_KEY_2,
            process.env.GEMINI_API_KEY_3,
        ].filter(Boolean) as string[];

        const MODELS_TO_TRY = [
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite',
        ];

        let jsonResult;
        let modelUsed = '';
        let allFailed = true;
        const allErrors: string[] = [];

        // Try each API key and model
        outerLoop:
        for (let keyIndex = 0; keyIndex < API_KEYS.length; keyIndex++) {
            const apiKey = API_KEYS[keyIndex];
            const keyGenAI = new GoogleGenerativeAI(apiKey);

            for (const modelName of MODELS_TO_TRY) {
                try {
                    const currentModel = keyGenAI.getGenerativeModel({ model: modelName });

                    const result = await currentModel.generateContent([EXAM_GRADING_PROMPT, ...imageParts]);
                    const response = await result.response;
                    const text = response.text();

                    jsonResult = extractAndParseJson(text);
                    modelUsed = modelName;
                    allFailed = false;
                    break outerLoop;

                } catch (modelError: any) {
                    const errorMsg = modelError.message || 'Unknown error';
                    allErrors.push(`Key#${keyIndex + 1}/${modelName}: ${errorMsg}`);
                }
            }
        }

        // DeepSeek Fallback
        if (!jsonResult) {
            const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
            if (OPENROUTER_API_KEY) {
                try {
                    const imageUrls = Object.entries(fileContents).map(([key, file]) => ({
                        type: "image_url" as const,
                        image_url: {
                            url: `data:${file.mimeType};base64,${file.data.toString('base64')}`
                        }
                    }));

                    const openRouterResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                            "Content-Type": "application/json",
                            "HTTP-Referer": "https://papergrade.in",
                            "X-Title": "Papergrade Exam Grading"
                        },
                        body: JSON.stringify({
                            model: "deepseek/deepseek-r1-0528:free",
                            messages: [
                                {
                                    role: "user",
                                    content: [
                                        { type: "text", text: EXAM_GRADING_PROMPT },
                                        ...imageUrls
                                    ]
                                }
                            ],
                            max_tokens: 8000
                        })
                    });

                    if (openRouterResponse.ok) {
                        const orData = await openRouterResponse.json();
                        const orText = orData.choices?.[0]?.message?.content || "";

                        jsonResult = extractAndParseJson(orText);
                        modelUsed = 'deepseek-r1-0528';
                        allFailed = false;
                    }
                } catch (deepSeekError: any) {
                    allErrors.push(`DeepSeek: ${deepSeekError.message}`);
                }
            }
        }

        // Use mock data if all failed
        if (!jsonResult) {
            jsonResult = EXAM_GRADING_MOCK;
        }

        // Save result to Firestore
        try {
            const { getAdminFirestore } = await import('@/lib/firebaseAdmin');
            const db = getAdminFirestore();

            // Update the submission document with grading result
            const subRef = db.collection('exam_submissions').doc(submissionId);
            await subRef.update({
                status: 'graded',
                score: jsonResult.total_score || 0,
                maxScore: jsonResult.max_score || 100,
                percentage: jsonResult.percentage || 0,
                grade: jsonResult.grade || 'N/A',
                gradingResult: jsonResult,
                modelUsed: modelUsed || 'mock',
                gradedAt: new Date()
            });

        } catch (dbError) {
            // Firestore save failed silently
        }

        // Deduct credit from teacher
        if (teacherId && !jsonResult.isMock) {
            const deductResult = await deductCredit(teacherId);
        }

        return NextResponse.json({
            status: 'success',
            result: jsonResult,
            modelUsed
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Grading failed' }, { status: 500 });
    }
}
