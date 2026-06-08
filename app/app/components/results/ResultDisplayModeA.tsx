'use client';

interface ModeAResult {
    summary: string;
    questions: Array<{
        q_no: number;
        text: string;
        answer: string;
        difficulty: string;
        topic: string;
    }>;
    isMock?: boolean;
}

interface ResultDisplayModeAProps {
    data: ModeAResult;
}

const difficultyColors: Record<string, string> = {
    'Easy': 'bg-green-600',
    'Medium': 'bg-yellow-600',
    'Hard': 'bg-red-600',
};

export function ResultDisplayModeA({ data }: ResultDisplayModeAProps) {
    return (
        <div className="space-y-6">
            {/* Demo Badge */}
            {data.isMock && (
                <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 flex items-center gap-2">
                    <span className="text-yellow-500 text-sm">⚠️ Demo Result (AI quota exceeded)</span>
                </div>
            )}

            {/* Summary Section */}
            <div className="bg-zinc-800/50 rounded-xl p-5 border border-zinc-700">
                <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-2">Summary</h4>
                <p className="text-white">{data.summary}</p>
            </div>

            {/* Questions Grid */}
            <div>
                <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    Questions & Answers ({data.questions?.length || 0})
                </h4>
                <div className="space-y-4">
                    {data.questions?.map((q, index) => (
                        <div
                            key={index}
                            className="bg-zinc-800/30 rounded-xl p-5 border border-zinc-800 hover:border-zinc-700 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm">
                                        {q.q_no}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-xs font-medium text-white ${difficultyColors[q.difficulty] || 'bg-zinc-600'}`}>
                                        {q.difficulty}
                                    </span>
                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-zinc-700 text-zinc-300">
                                        {q.topic}
                                    </span>
                                </div>
                            </div>

                            <h5 className="font-medium text-white mb-3">{q.text}</h5>

                            <div className="bg-zinc-900 rounded-lg p-4 border-l-4 border-blue-500">
                                <p className="text-sm text-zinc-300 leading-relaxed">{q.answer}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
