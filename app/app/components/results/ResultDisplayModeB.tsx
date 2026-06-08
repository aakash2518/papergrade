'use client';

interface ModeBResult {
    total_score: number;
    max_score: number;
    summary: {
        total_questions: number;
        total_answers: number;
        total_marks: number;
        marks_awarded: number;
        percentage: number;
        grade: string;
    };
    evaluation: Array<{
        q_no: number;
        status: string;
        marks_awarded: number;
        student_answer: string;
        remark: string;
    }>;
    improvements: string[];
    isMock?: boolean;
}

interface ResultDisplayModeBProps {
    data: ModeBResult;
}

const statusColors: Record<string, { bg: string; text: string }> = {
    'Correct': { bg: 'bg-green-600', text: 'text-green-400' },
    'Incorrect': { bg: 'bg-red-600', text: 'text-red-400' },
    'Partial': { bg: 'bg-yellow-600', text: 'text-yellow-400' },
};

const gradeColors: Record<string, string> = {
    'A+': 'text-green-400',
    'A': 'text-green-400',
    'B+': 'text-blue-400',
    'B': 'text-blue-400',
    'C+': 'text-yellow-400',
    'C': 'text-yellow-400',
    'D': 'text-orange-400',
    'F': 'text-red-400',
};

export function ResultDisplayModeB({ data }: ResultDisplayModeBProps) {
    const percentage = data.summary?.percentage || Math.round((data.total_score / data.max_score) * 100);

    return (
        <div className="space-y-6">
            {/* Demo Badge */}
            {data.isMock && (
                <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 flex items-center gap-2">
                    <span className="text-yellow-500 text-sm">⚠️ Demo Result (AI quota exceeded)</span>
                </div>
            )}

            {/* Score Card */}
            <div className="bg-gradient-to-br from-zinc-800 to-zinc-900 rounded-2xl p-6 border border-zinc-700">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-zinc-400 mb-1">Total Score</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-5xl font-bold text-white">{data.total_score}</span>
                            <span className="text-2xl text-zinc-500">/ {data.max_score}</span>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className={`text-6xl font-bold ${gradeColors[data.summary?.grade] || 'text-white'}`}>
                            {data.summary?.grade || 'N/A'}
                        </div>
                        <p className="text-sm text-zinc-400 mt-1">{percentage}%</p>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-6 h-3 bg-zinc-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                    />
                </div>

                {/* Stats Row */}
                <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                    <div>
                        <p className="text-2xl font-bold text-white">{data.summary?.total_questions || 0}</p>
                        <p className="text-xs text-zinc-400">Questions</p>
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-green-400">
                            {data.evaluation?.filter(e => e.status === 'Correct').length || 0}
                        </p>
                        <p className="text-xs text-zinc-400">Correct</p>
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-red-400">
                            {data.evaluation?.filter(e => e.status === 'Incorrect').length || 0}
                        </p>
                        <p className="text-xs text-zinc-400">Wrong</p>
                    </div>
                </div>
            </div>

            {/* Detailed Evaluation */}
            <div>
                <h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    Question-wise Breakdown
                </h4>
                <div className="space-y-3">
                    {data.evaluation?.map((item, index) => {
                        const colors = statusColors[item.status] || { bg: 'bg-zinc-600', text: 'text-zinc-400' };
                        return (
                            <div
                                key={index}
                                className="bg-zinc-800/30 rounded-xl p-4 border border-zinc-800"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center justify-center w-7 h-7 rounded-full bg-zinc-700 text-white font-bold text-xs">
                                            Q{item.q_no}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium text-white ${colors.bg}`}>
                                            {item.status}
                                        </span>
                                    </div>
                                    <span className={`font-bold ${colors.text}`}>+{item.marks_awarded}</span>
                                </div>

                                {item.student_answer && (
                                    <p className="text-sm text-zinc-400 mb-2">
                                        <span className="text-zinc-500">Answer:</span> "{item.student_answer}"
                                    </p>
                                )}

                                <p className="text-sm text-zinc-300 italic">{item.remark}</p>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Improvements */}
            {data.improvements && data.improvements.length > 0 && (
                <div className="bg-blue-900/20 border border-blue-800 rounded-xl p-5">
                    <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wide mb-3">
                        💡 Suggestions for Improvement
                    </h4>
                    <ul className="space-y-2">
                        {data.improvements.map((tip, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm text-blue-200">
                                <span className="text-blue-400 mt-0.5">•</span>
                                {tip}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
