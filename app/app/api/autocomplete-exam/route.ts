import { NextRequest, NextResponse } from 'next/server';

// Common Indian exams database for fast matching
const EXAM_DATABASE = [
    // School Boards
    'CBSE Class 10', 'CBSE Class 12', 'CBSE Class 10 Science', 'CBSE Class 12 Physics',
    'CBSE Class 12 Chemistry', 'CBSE Class 12 Mathematics', 'CBSE Class 12 Biology',
    'ICSE Class 10', 'ICSE Class 12', 'ISC Class 12',
    'State Board Class 10', 'State Board Class 12',

    // Engineering Entrance
    'JEE Main', 'JEE Advanced', 'JEE Main Physics', 'JEE Main Chemistry', 'JEE Main Mathematics',
    'BITSAT', 'VITEEE', 'SRMJEEE', 'COMEDK', 'MHT CET', 'KCET', 'WBJEE', 'AP EAMCET', 'TS EAMCET',

    // Medical Entrance
    'NEET', 'NEET Biology', 'NEET Physics', 'NEET Chemistry', 'AIIMS', 'JIPMER',

    // MBA/Management
    'CAT', 'CAT Verbal Ability', 'CAT Quantitative Aptitude', 'CAT DILR',
    'XAT', 'MAT', 'SNAP', 'CMAT', 'NMAT', 'IIFT', 'TISSNET',

    // Civil Services
    'UPSC CSE Prelims', 'UPSC CSE Mains', 'UPSC CSE Essay', 'UPSC IAS',
    'UPSC IPS', 'UPSC IFS', 'State PSC',

    // Banking & SSC
    'SBI PO', 'SBI Clerk', 'IBPS PO', 'IBPS Clerk', 'IBPS RRB', 'RBI Grade B',
    'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD',

    // Engineering Services
    'GATE', 'GATE CSE', 'GATE ECE', 'GATE EE', 'GATE ME', 'GATE Civil',
    'ESE', 'ISRO Scientist',

    // Law Entrance
    'CLAT', 'AILET', 'LSAT India', 'MH CET Law',

    // Language Proficiency
    'IELTS', 'IELTS Speaking', 'IELTS Writing', 'IELTS Reading', 'IELTS Listening',
    'TOEFL', 'TOEFL iBT', 'PTE Academic', 'Duolingo English Test',
    'GRE', 'GRE Verbal', 'GRE Quantitative', 'GMAT',
    'German A1', 'German A2', 'German B1', 'German B2', 'Goethe B1', 'Goethe B2',
    'French DELF A1', 'French DELF A2', 'French DELF B1', 'French DELF B2',
    'Japanese JLPT N5', 'Japanese JLPT N4', 'Japanese JLPT N3', 'Japanese JLPT N2', 'Japanese JLPT N1',

    // Professional Certifications
    'CA Foundation', 'CA Intermediate', 'CA Final',
    'CS Foundation', 'CS Executive', 'CS Professional',
    'CMA Foundation', 'CMA Intermediate', 'CMA Final',
    'ACCA', 'CFA Level 1', 'CFA Level 2', 'CFA Level 3',

    // IT Certifications
    'AWS Solutions Architect', 'AWS Developer', 'Azure Administrator',
    'Google Cloud Professional', 'CCNA', 'CCNP', 'CompTIA A+', 'CompTIA Security+',

    // Medical PG
    'NEET PG', 'INICET', 'FMGE', 'USMLE Step 1', 'USMLE Step 2',

    // Defence
    'NDA', 'CDS', 'AFCAT', 'Indian Navy SSR', 'Indian Army GD',

    // UGC NET
    'UGC NET', 'UGC NET Paper 1', 'CSIR NET', 'SET',
];

// Fuzzy match function
function fuzzyMatch(query: string, target: string): number {
    const q = query.toLowerCase();
    const t = target.toLowerCase();

    // Exact match at start
    if (t.startsWith(q)) return 100;

    // Contains match
    if (t.includes(q)) return 80;

    // Abbreviation match (e.g., "JM" matches "JEE Main")
    const words = t.split(' ');
    const abbrev = words.map(w => w[0]).join('').toLowerCase();
    if (abbrev.startsWith(q)) return 70;

    // Partial word match
    const queryWords = q.split(' ');
    let matchCount = 0;
    for (const qw of queryWords) {
        if (words.some(tw => tw.toLowerCase().startsWith(qw))) {
            matchCount++;
        }
    }
    if (matchCount > 0) return 50 + (matchCount / queryWords.length) * 30;

    return 0;
}

export async function POST(request: NextRequest) {
    try {
        const { query } = await request.json();

        if (!query || query.trim().length < 2) {
            return NextResponse.json({ suggestions: [] });
        }

        const trimmedQuery = query.trim();

        // First, try local database matching (fast)
        const localMatches = EXAM_DATABASE
            .map(exam => ({ exam, score: fuzzyMatch(trimmedQuery, exam) }))
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 6)
            .map(item => item.exam);

        // If we have good local matches, return them immediately
        if (localMatches.length >= 3) {
            return NextResponse.json({ suggestions: localMatches });
        }

        // Otherwise, try OpenRouter for more suggestions
        const apiKey = process.env.OPENROUTER_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ suggestions: localMatches });
        }

        try {
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://papergrade.in',
                },
                body: JSON.stringify({
                    model: 'openai/gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are an exam suggestion assistant. Given a partial exam name, suggest complete exam names. Return ONLY a JSON array of 5 exam suggestions. No explanation, just the JSON array.'
                        },
                        {
                            role: 'user',
                            content: `Suggest complete exam names for: "${trimmedQuery}". Include variations like subjects or levels if applicable. Return as JSON array.`
                        }
                    ],
                    max_tokens: 150,
                    temperature: 0.3,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                const content = data.choices?.[0]?.message?.content || '';

                // Try to parse JSON from response
                const jsonMatch = content.match(/\[[\s\S]*\]/);
                if (jsonMatch) {
                    const aiSuggestions = JSON.parse(jsonMatch[0]);
                    // Combine local and AI suggestions, removing duplicates
                    const combined = [...new Set([...localMatches, ...aiSuggestions])];
                    return NextResponse.json({ suggestions: combined.slice(0, 6) });
                }
            }
        } catch (aiError) {
            console.error('AI suggestion failed:', aiError);
        }

        return NextResponse.json({ suggestions: localMatches });

    } catch (error) {
        console.error('Autocomplete error:', error);
        return NextResponse.json({ suggestions: [] });
    }
}
