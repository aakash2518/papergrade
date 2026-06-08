'use client';

interface ModeCResult {
    strengths: string[];
    weaknesses: string[];
    completeness_score: string;
    overall_score?: number;
    difficulty_level?: string;
    summary: string;
    isMock?: boolean;
}

interface ResultDisplayModeCProps {
    data: ModeCResult;
}

const completenessColors: Record<string, { bg: string; text: string; icon: string }> = {
    'High': { bg: 'bg-green-900/30', text: 'text-green-400', icon: '✓' },
    'Medium': { bg: 'bg-yellow-900/30', text: 'text-yellow-400', icon: '~' },
    'Low': { bg: 'bg-red-900/30', text: 'text-red-400', icon: '!' },
};

const difficultyColors: Record<string, { bg: string; text: string }> = {
    'Easy': { bg: 'bg-green-600', text: 'text-white' },
    'Medium': { bg: 'bg-amber-600', text: 'text-white' },
    'Hard': { bg: 'bg-red-600', text: 'text-white' },
};

export function ResultDisplayModeC({ data }: ResultDisplayModeCProps) {
    const completeness = completenessColors[data.completeness_score] || completenessColors['Medium'];
    const difficulty = difficultyColors[data.difficulty_level || 'Medium'] || difficultyColors['Medium'];
    const scoreColor = data.overall_score != null
        ? (data.overall_score >= 70 ? 'text-green-400' : data.overall_score >= 40 ? 'text-amber-400' : 'text-red-400')
        : 'text-white';

    return (
        <div className="space-y-6">
            {/* Demo Badge */}
            {data.isMock && (
                <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 flex items-center gap-2">
                    <span className="text-yellow-500 text-sm">⚠️ Demo Result (AI quota exceeded)</span>
                </div>
            )}

            {/* Overall Score & Difficulty Card */}
            {data.overall_score != null && (
                <div className="rounded-xl p-6 bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-zinc-400 mb-1">Overall Score</p>
                            <p className={`text-5xl font-bold ${scoreColor}`}>
                                {data.overall_score}<span className="text-2xl text-zinc-500">/100</span>
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm text-zinc-400 mb-2">Difficulty Level</p>
                            <span className={`px-4 py-2 rounded-full text-sm font-bold ${difficulty.bg} ${difficulty.text}`}>
                                {data.difficulty_level || 'N/A'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Completeness Score */}
            <div className={`rounded-xl p-5 border ${completeness.bg} border-opacity-50`}>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-zinc-400 mb-1">Completeness Score</p>
                        <p className={`text-3xl font-bold ${completeness.text}`}>
                            {data.completeness_score}
                        </p>
                    </div>
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl font-bold ${completeness.bg} ${completeness.text}`}>
                        {completeness.icon}
                    </div>
                </div>
            </div>

            {/* Summary */}
            <div className="bg-zinc-800/50 rounded-xl p-5 border border-zinc-700">
                <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-2">Summary</h4>
                <p className="text-white leading-relaxed">{data.summary}</p>
            </div>

            {/* Strengths & Weaknesses Grid */}
            <div className="grid md:grid-cols-2 gap-4">
                {/* Strengths */}
                <div className="bg-green-900/20 border border-green-800/50 rounded-xl p-5">
                    <h4 className="text-sm font-semibold text-green-400 uppercase tracking-wide mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Strengths
                    </h4>
                    <ul className="space-y-2">
                        {data.strengths?.map((item, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm text-green-200">
                                <span className="text-green-400 mt-0.5">+</span>
                                {item}
                            </li>
                        ))}
                        {(!data.strengths || data.strengths.length === 0) && (
                            <li className="text-sm text-zinc-500 italic">No specific strengths identified</li>
                        )}
                    </ul>
                </div>

                {/* Weaknesses */}
                <div className="bg-red-900/20 border border-red-800/50 rounded-xl p-5">
                    <h4 className="text-sm font-semibold text-red-400 uppercase tracking-wide mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        Areas to Improve
                    </h4>
                    <ul className="space-y-2">
                        {data.weaknesses?.map((item, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm text-red-200">
                                <span className="text-red-400 mt-0.5">-</span>
                                {item}
                            </li>
                        ))}
                        {(!data.weaknesses || data.weaknesses.length === 0) && (
                            <li className="text-sm text-zinc-500 italic">No specific weaknesses identified</li>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
}
