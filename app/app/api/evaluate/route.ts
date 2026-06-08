import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { checkCredits, deductCredit } from '@/app/actions/credits';

// Note: GoogleGenerativeAI is initialized inside the POST handler with API keys
// This prevents build-time errors when environment variables aren't available

export async function POST(req: NextRequest) {
    try {
        const { taskId, mode, filePaths, userId } = await req.json();

        if (!taskId || !mode || !filePaths) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Credit Check - Backend Only
        if (userId) {
            const creditResult = await checkCredits(userId);
            if ('error' in creditResult) {
                return NextResponse.json({ error: creditResult.error }, { status: 403 });
            }
            if (creditResult.credits <= 0) {
                return NextResponse.json({
                    error: 'No credits remaining. Please upgrade to continue.',
                    code: 'NO_CREDITS'
                }, { status: 402 });
            }
            console.log(`User ${userId} has ${creditResult.credits} credits`);
        }

        const supabase = createAdminClient();

        // 1. Download Files from Supabase Storage
        const fileContents: Record<string, { data: Buffer, mimeType: string }> = {};

        for (const [key, path] of Object.entries(filePaths)) {
            const { data, error } = await supabase.storage
                .from('uploads')
                .download(path as string);

            if (error) throw new Error(`Download failed for ${key}: ${error.message}`);

            // Convert Blob to Buffer
            const arrayBuffer = await data.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            fileContents[key] = {
                data: buffer,
                mimeType: data.type
            };
        }

        // 2. Models are now created dynamically in the fallback chain
        // See section 4 below for the model fallback logic
        // 3. Construct Prompts & Inputs based on Mode
        let prompt = "";
        const imageParts: any[] = [];

        Object.entries(fileContents).forEach(([key, file]) => {
            // Force PDF mime-type if file path ends in .pdf or if generic stream
            let mimeType = file.mimeType;
            if (key.toLowerCase().endsWith('.pdf') || (filePaths[key] && filePaths[key].toLowerCase().endsWith('.pdf'))) {
                mimeType = 'application/pdf';
            }

            imageParts.push({
                inlineData: {
                    data: file.data.toString('base64'),
                    mimeType: mimeType
                }
            });
        });

        if (mode === 'A') {
            prompt = `
            You are an expert examination system.
            You are given a Question Paper images/pdf.
            
            TASK:
            1. Extract all questions from the paper.
            2. For each question, generate a detailed correct answer.
            3. Assess the difficulty level (Easy/Medium/Hard) for each.
            4. Identify the Topic/Concept for each question.
            5. Provide a summary of the overall paper difficulty and topic distribution.

            OUTPUT FORMAT:
            Return valid JSON ONLY with this structure:
            {
                "summary": "...",
                "questions": [
                    { "q_no": 1, "text": "...", "answer": "...", "difficulty": "...", "topic": "..." }
                ]
            }
            `;
        } else if (mode === 'B') {
            prompt = `
            You are an expert exam evaluator. Do very lenient evaluation of the answer sheet.
            Give some marks even if student has written something related to the question.
            Analyze the student's answer sheet in relation to the question paper and provided answer key.

            TASK:
            1. Compare the Answer Key against the Question Paper.
            2. Calculate the total score obtained.
            3. Provide a question-wise breakdown.
            4. List specific mistakes made.
            5. Provide suggestions for improvement.

            REQUIRED Output Sections for EACH Question:
            - Question Text
            - Student's Answer (verbatim)
            - Marks Scored
            - Feedback

            OUTPUT FORMAT:
            Return valid JSON ONLY with this structure:
            {
                "total_score": 0,
                "max_score": 100,
                "summary": {
                    "total_questions": 0,
                    "total_answers": 0,
                    "total_marks": 0,
                    "marks_awarded": 0,
                    "percentage": 0,
                    "grade": "N/A"
                },
                "evaluation": [
                    { "q_no": 1, "status": "Correct/Incorrect/Partial", "marks_awarded": 5, "student_answer": "...", "remark": "..." }
                ],
                "improvements": ["..."]
            }
            `;
        } else if (mode === 'C') {
            prompt = `
            You are a teaching assistant and exam evaluator.
            You are given an Answer Key / Student Sheet.

            TASK:
            1. Analyze the quality of the answers provided.
            2. Identify strong points and weak points.
            3. Check for completeness (are steps missing?).
            4. Provide a summary of the student's understanding.
            5. Rate the overall quality of answers from 0 to 100.
            6. Assess the difficulty level of the paper (Easy/Medium/Hard).

            OUTPUT FORMAT:
            Return valid JSON ONLY with this structure:
            {
                "strengths": ["..."],
                "weaknesses": ["..."],
                "completeness_score": "High/Medium/Low",
                "overall_score": 75,
                "difficulty_level": "Easy/Medium/Hard",
                "summary": "..."
            }
            `;
        }

        // Helper: Extract and parse JSON from Gemini response
        const extractAndParseJson = (text: string): any => {
            console.log("Attempting to parse JSON...");

            // Step 1: Remove markdown code blocks
            let cleaned = text
                .replace(/```json\s*/gi, '')
                .replace(/```\s*/g, '')
                .trim();

            // Step 2: Find the JSON object boundaries
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');

            if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
                throw new Error('No valid JSON object found in response');
            }

            // Step 3: Extract just the JSON portion
            let jsonStr = cleaned.substring(firstBrace, lastBrace + 1);
            console.log("Extracted JSON length:", jsonStr.length);
            console.log("JSON starts with:", jsonStr.substring(0, 50));

            // Step 4: Try to parse directly first
            try {
                return JSON.parse(jsonStr);
            } catch (e) {
                console.log("Direct parse failed, trying cleanup...");
            }

            // Step 5: Clean up common issues
            // Remove control characters except newlines
            jsonStr = jsonStr.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, '');

            // Remove trailing commas
            jsonStr = jsonStr.replace(/,\s*([}\]])/g, '$1');

            // Try again
            try {
                return JSON.parse(jsonStr);
            } catch (e) {
                console.log("Cleaned parse failed too, last resort...");
            }

            // Step 6: Last resort - try with newlines replaced
            jsonStr = jsonStr.replace(/\n/g, ' ').replace(/\r/g, ' ');
            return JSON.parse(jsonStr);
        };

        // 4. Call Gemini with Key + Model Fallback Chain
        // Collect all API keys from environment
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
        let keyUsed = 0;
        let allFailed = true;
        const allErrors: string[] = [];

        // Outer loop: Try each API key
        outerLoop:
        for (let keyIndex = 0; keyIndex < API_KEYS.length; keyIndex++) {
            const apiKey = API_KEYS[keyIndex];
            const keyGenAI = new GoogleGenerativeAI(apiKey);
            console.log(`🔑 Trying API Key #${keyIndex + 1}`);

            // Inner loop: Try each model with this key
            for (const modelName of MODELS_TO_TRY) {
                try {
                    console.log(`  🔄 Trying model: ${modelName}`);
                    const currentModel = keyGenAI.getGenerativeModel({ model: modelName });

                    const result = await currentModel.generateContent([prompt, ...imageParts]);
                    const response = await result.response;
                    const text = response.text();

                    console.log(`  ✅ ${modelName} responded with ${text.length} chars`);
                    console.log("  Gemini Response First 300 chars:", text.substring(0, 300));

                    jsonResult = extractAndParseJson(text);
                    modelUsed = modelName;
                    keyUsed = keyIndex + 1;
                    allFailed = false;
                    console.log(`  ✓ JSON Parsing Succeeded using Key #${keyUsed}, ${modelName}!`);
                    break outerLoop; // Success! Exit both loops

                } catch (modelError: any) {
                    const errorMsg = modelError.message || 'Unknown error';
                    console.error(`  ❌ Key #${keyIndex + 1} + ${modelName} failed:`, errorMsg);
                    allErrors.push(`Key#${keyIndex + 1}/${modelName}: ${errorMsg}`);

                    // If it's a parsing error (not quota), we got a response but couldn't parse it
                    // Still try other models/keys in case they produce better output
                    if (errorMsg.includes('JSON') || errorMsg.includes('parse')) {
                        console.log("  ⚠️ Parse error - continuing to try other options");
                    }
                    // Continue to next model/key
                }
            }
        }

        // If everything failed, send email alert
        if (allFailed) {
            console.error("🚨 ALL GEMINI KEYS AND MODELS FAILED! Trying DeepSeek fallback...");

            // Async email alert (don't block the response)
            import('@/lib/emailAlerts').then(({ sendQuotaExceededEmail, logQuotaExceeded }) => {
                sendQuotaExceededEmail({
                    modelsTried: MODELS_TO_TRY,
                    errorMessage: `Tried ${API_KEYS.length} keys. Errors: ${allErrors.slice(-3).join(' | ')}`,
                    timestamp: new Date()
                });
                logQuotaExceeded({
                    modelsTried: MODELS_TO_TRY,
                    errorMessage: allErrors.join(' | ')
                });
            }).catch(console.error);
        }

        // FALLBACK: Try DeepSeek via OpenRouter if Gemini failed
        if (!jsonResult) {
            const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
            if (OPENROUTER_API_KEY) {
                console.log("🔄 Trying DeepSeek R1 via OpenRouter...");
                try {
                    // Convert images to base64 URLs for OpenRouter
                    const imageUrls = Object.entries(fileContents).map(([key, file]) => {
                        let mimeType = file.mimeType;
                        if (key.toLowerCase().endsWith('.pdf') || (filePaths[key] && filePaths[key].toLowerCase().endsWith('.pdf'))) {
                            mimeType = 'application/pdf';
                        }
                        return {
                            type: "image_url" as const,
                            image_url: {
                                url: `data:${mimeType};base64,${file.data.toString('base64')}`
                            }
                        };
                    });

                    const openRouterResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                            "Content-Type": "application/json",
                            "HTTP-Referer": "https://papergrade.in",
                            "X-Title": "Papergrade Evaluation"
                        },
                        body: JSON.stringify({
                            model: "deepseek/deepseek-r1-0528:free",
                            messages: [
                                {
                                    role: "user",
                                    content: [
                                        { type: "text", text: prompt },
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
                        console.log(`✅ DeepSeek responded with ${orText.length} chars`);
                        console.log("DeepSeek Response First 300 chars:", orText.substring(0, 300));

                        jsonResult = extractAndParseJson(orText);
                        modelUsed = 'deepseek-r1-0528';
                        allFailed = false;
                        console.log("✓ JSON Parsing Succeeded using DeepSeek!");
                    } else {
                        const errorText = await openRouterResponse.text();
                        console.error("❌ DeepSeek failed:", errorText);
                        allErrors.push(`DeepSeek: ${errorText}`);
                    }
                } catch (deepSeekError: any) {
                    console.error("❌ DeepSeek error:", deepSeekError.message);
                    allErrors.push(`DeepSeek: ${deepSeekError.message}`);
                }
            } else {
                console.log("⚠️ No OpenRouter API key configured, skipping DeepSeek fallback");
            }
        }

        // Use mock data if no result
        if (!jsonResult) {
            console.log("⚠️ Using fallback mock data");


            // FALLBACK MOCK DATA
            if (mode === 'A') {
                jsonResult = {
                    "isMock": true,
                    // Original: "DEMO RESULT (AI Quota/Error): This is a standard Physics paper focusing on Mechanics."
                    "summary": "We are having some trouble connecting to the service. Please try again later.",
                    "questions": [
                        { "q_no": 1, "text": "Define Newton's First Law.", "answer": "An object remains at rest or in uniform motion unless acted upon by a force.", "difficulty": "Easy", "topic": "Laws of Motion" },
                        { "q_no": 2, "text": "Calculate Kinetic Energy of 2kg mass at 3m/s.", "answer": "KE = 0.5 * m * v^2 = 0.5 * 2 * 9 = 9 Joules.", "difficulty": "Medium", "topic": "Work & Energy" }
                    ]
                };
            } else if (mode === 'B') {
                jsonResult = {
                    "isMock": true,
                    "total_score": 75,
                    "max_score": 100,
                    "summary": {
                        "total_questions": 10,
                        "total_answers": 10,
                        "total_marks": 100,
                        "marks_awarded": 75,
                        "percentage": 75,
                        "grade": "B"
                    },
                    "evaluation": [
                        { "q_no": 1, "status": "Correct", "marks_awarded": 5, "student_answer": "Answer Text", "remark": "Good job." }
                    ],
                    "improvements": ["Review basics"]
                };
            } else {
                jsonResult = {
                    "isMock": true,
                    "strengths": ["Clear handwriting"],
                    "weaknesses": ["Incomplete"],
                    "completeness_score": "Medium",
                    "overall_score": 0,
                    "difficulty_level": "N/A",
                    // Original: "DEMO RESULT (AI Quota/Error)."
                    "summary": "We are having some trouble connecting to the service. Please try again later."
                };
            }
        }

        // 5. Save to Firestore (Database Persistence)
        try {
            // We use the "hybrid" approach: Files in Supabase (already done), Metadata/JSON in Firestore.
            const { getAdminFirestore } = await import('@/lib/firebaseAdmin');
            const db = getAdminFirestore();

            // Create a document reference with the Task ID
            const docRef = db.collection('evaluations').doc(taskId);

            // Prepare data payload
            const evaluationData = {
                taskId: taskId,
                mode: mode,
                filePaths: filePaths, // Paths in Supabase Storage
                result: jsonResult,   // The Analysis Result
                modelUsed: modelUsed || 'mock', // Track which model was used
                createdAt: new Date(),
                userId: userId || 'anonymous' // Capture User ID
            };

            // Using set (overwrite if exists, though tasks should be unique)
            await docRef.set(evaluationData, { merge: true });
            console.log("Saved evaluation to Firestore:", taskId);

        } catch (dbError) {
            console.error("Firestore Save Failed:", dbError);
            // We don't block the response if save fails, but we log it.
        }

        // Deduct 1 credit after successful evaluation (backend only)
        if (userId) {
            const deductResult = await deductCredit(userId);
            if ('error' in deductResult) {
                console.error("Credit deduction failed:", deductResult.error);
            } else {
                console.log(`Credit deducted. User ${userId} now has ${deductResult.remainingCredits} credits`);
            }
        }

        return NextResponse.json({
            status: 'success',
            result: jsonResult
        });

    } catch (error: any) {
        console.error('Evaluation Error:', error);
        return NextResponse.json({ error: error.message || 'Evaluation failed' }, { status: 500 });
    }
}
