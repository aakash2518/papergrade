import { NextRequest, NextResponse } from 'next/server';

// OpenRouter API endpoint for exam classification
// NO GEMINI - Using OpenRouter only

export async function POST(req: NextRequest) {
    try {
        const { examName } = await req.json();

        if (!examName || typeof examName !== 'string') {
            return NextResponse.json({ error: 'Exam name is required' }, { status: 400 });
        }

        const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

        if (!OPENROUTER_API_KEY) {
            console.warn('OpenRouter API key not configured, using fallback classification');
            return NextResponse.json(getFallbackClassification(examName));
        }

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://papergrade.in',
                'X-Title': 'PaperGrade Exam Classifier',
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-120b:free',
                messages: [
                    {
                        role: 'system',
                        content: `You are an exam classification expert. Given an exam name, identify its properties.
                        
Return ONLY valid JSON with this exact structure:
{
  "exam_type": "brief description of the exam",
  "exam_category": "one of: school, undergraduate, postgraduate, competitive, language, certification, unknown",
  "evaluation_style": "one of: objective, subjective, mixed",
  "marking_behavior": "one of: strict, language_based, concept_based"
}

Guidelines:
- School exams (CBSE, ICSE, state boards, A-levels, etc.) → category: "school"
- University/college exams → category: "undergraduate" or "postgraduate"
- Entrance exams (JEE, NEET, CAT, GRE, GMAT, GATE, UPSC, etc.) → category: "competitive"
- Language exams (IELTS, TOEFL, TOEIC, Goethe, DELF, etc.) → category: "language"
- Professional certifications (AWS, PMP, CFA, etc.) → category: "certification"
- If unknown, use category: "unknown"

For evaluation_style:
- MCQ-only exams → "objective"
- Essay/written exams → "subjective"
- Mix of both → "mixed"

For marking_behavior:
- Technical/science exams → "strict"
- Language/essay exams → "language_based"
- Conceptual understanding exams → "concept_based"`
                    },
                    {
                        role: 'user',
                        content: `Classify this exam: "${examName}"`
                    }
                ],
                temperature: 0.3,
                max_tokens: 200,
            }),
        });

        if (!response.ok) {
            console.error('OpenRouter API error:', response.status);
            return NextResponse.json(getFallbackClassification(examName));
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            return NextResponse.json(getFallbackClassification(examName));
        }

        try {
            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                return NextResponse.json(getFallbackClassification(examName));
            }

            const classification = JSON.parse(jsonMatch[0]);

            // Validate and normalize the response
            const validCategories = ['school', 'undergraduate', 'postgraduate', 'competitive', 'language', 'certification', 'unknown'];
            const validEvalStyles = ['objective', 'subjective', 'mixed'];
            const validMarkingBehaviors = ['strict', 'language_based', 'concept_based'];

            return NextResponse.json({
                exam_type: classification.exam_type || examName,
                exam_category: validCategories.includes(classification.exam_category) ? classification.exam_category : 'unknown',
                evaluation_style: validEvalStyles.includes(classification.evaluation_style) ? classification.evaluation_style : 'mixed',
                marking_behavior: validMarkingBehaviors.includes(classification.marking_behavior) ? classification.marking_behavior : 'concept_based',
            });

        } catch (parseError) {
            console.error('Failed to parse OpenRouter response:', parseError);
            return NextResponse.json(getFallbackClassification(examName));
        }

    } catch (error: any) {
        console.error('Exam classification error:', error);
        return NextResponse.json({ error: 'Classification failed' }, { status: 500 });
    }
}

// Fallback classification when API is unavailable
function getFallbackClassification(examName: string) {
    const name = examName.toLowerCase();

    // School exams
    if (name.includes('cbse') || name.includes('icse') || name.includes('class') || name.includes('board') || name.includes('gcse') || name.includes('a-level')) {
        return { exam_type: examName, exam_category: 'school', evaluation_style: 'mixed', marking_behavior: 'concept_based' };
    }

    // Competitive exams
    if (name.includes('jee') || name.includes('neet') || name.includes('cat') || name.includes('gre') || name.includes('gmat') || name.includes('gate') || name.includes('upsc')) {
        return { exam_type: examName, exam_category: 'competitive', evaluation_style: 'objective', marking_behavior: 'strict' };
    }

    // Language exams
    if (name.includes('ielts') || name.includes('toefl') || name.includes('toeic') || name.includes('goethe') || name.includes('delf')) {
        return { exam_type: examName, exam_category: 'language', evaluation_style: 'mixed', marking_behavior: 'language_based' };
    }

    // Default fallback
    return { exam_type: examName, exam_category: 'unknown', evaluation_style: 'mixed', marking_behavior: 'concept_based' };
}
