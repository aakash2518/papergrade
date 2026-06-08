'use client';

import { useState } from 'react';
import { UploadQP } from '@/app/components/upload/UploadQP';
import { UploadQPAK } from '@/app/components/upload/UploadQPAK';
import { UploadAK } from '@/app/components/upload/UploadAK';
import { UploadModeD } from '@/app/components/upload/UploadModeD';

type ServiceMode = 'A' | 'B' | 'C' | 'D' | null;

export default function UploadPage() {
    const [selectedMode, setSelectedMode] = useState<ServiceMode>(null);

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-white mb-8">Evaluation by ParikshYantra</h1>

            {/* Selection Grid */}
            {!selectedMode && (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Option A */}
                    <button
                        onClick={() => setSelectedMode('A')}
                        className="group flex flex-col items-start text-left p-6 h-64 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-blue-500 hover:bg-zinc-900/50 transition-all relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-blue-500/10 transition-colors"></div>
                        <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold mb-4 z-10">A</div>
                        <h3 className="text-xl font-bold text-white mb-2 z-10">QP Only</h3>
                        <p className="text-zinc-400 text-sm z-10">Upload only the Question Paper. We'll generate answers, difficulty level, and a topic breakdown.</p>
                        <span className="mt-auto text-blue-500 text-sm font-medium items-center gap-1 flex">Select This Service &rarr;</span>
                    </button>

                    {/* Option B */}
                    <button
                        onClick={() => setSelectedMode('B')}
                        className="group flex flex-col items-start text-left p-6 h-64 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-purple-500 hover:bg-zinc-900/50 transition-all relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-purple-500/10 transition-colors"></div>
                        <div className="w-10 h-10 rounded-lg bg-purple-600 flex items-center justify-center text-white font-bold mb-4 z-10">B</div>
                        <h3 className="text-xl font-bold text-white mb-2 z-10">QP + Answer Key</h3>
                        <p className="text-zinc-400 text-sm z-10">Upload both files for a comprehensive comparison, scoring, and correction report.</p>
                        <span className="mt-auto text-purple-500 text-sm font-medium items-center gap-1 flex">Select This Service &rarr;</span>
                    </button>

                    {/* Option C */}
                    <button
                        onClick={() => setSelectedMode('C')}
                        className="group flex flex-col items-start text-left p-6 h-64 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-green-500 hover:bg-zinc-900/50 transition-all relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-green-500/10 transition-colors"></div>
                        <div className="w-10 h-10 rounded-lg bg-green-600 flex items-center justify-center text-white font-bold mb-4 z-10">C</div>
                        <h3 className="text-xl font-bold text-white mb-2 z-10">Answer Key Only</h3>
                        <p className="text-zinc-400 text-sm z-10">Upload a standalone answer sheet to analyze strengths, weaknesses, and missing points.</p>
                        <span className="mt-auto text-green-500 text-sm font-medium items-center gap-1 flex">Select This Service &rarr;</span>
                    </button>

                    {/* Option D - Python Full Evaluation */}
                    <button
                        onClick={() => setSelectedMode('D')}
                        className="group flex flex-col items-start text-left p-6 h-64 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500 hover:bg-zinc-900/50 transition-all relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-pink-500/5 to-purple-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:from-pink-500/10 group-hover:to-purple-500/10 transition-colors"></div>
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 flex items-center justify-center text-white font-bold mb-4 z-10">D</div>
                        <h3 className="text-xl font-bold text-white mb-2 z-10">Full AI Evaluation</h3>
                        <p className="text-zinc-400 text-sm z-10">Upload QP, Answer Key, and Student Sheet. Get a professional PDF report with detailed grading.</p>
                        <span className="mt-auto bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent text-sm font-medium items-center gap-1 flex">⭐ Pro Evaluation &rarr;</span>
                    </button>
                </div>
            )}

            {/* Selected Component View */}
            {selectedMode && (
                <div className="space-y-6">
                    <button
                        onClick={() => setSelectedMode(null)}
                        className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-medium transition-colors"
                    >
                        &larr; Back to Services
                    </button>

                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                        {selectedMode === 'A' && <UploadQP />}
                        {selectedMode === 'B' && <UploadQPAK />}
                        {selectedMode === 'C' && <UploadAK />}
                        {selectedMode === 'D' && <UploadModeD />}
                    </div>
                </div>
            )}
        </div>
    );
}
