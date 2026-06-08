'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

const BOARDS = [
    { value: 'CBSE', label: 'CBSE', icon: '📘' },
    { value: 'ICSE', label: 'ICSE', icon: '📗' },
    { value: 'ISC', label: 'ISC', icon: '📙' },
    { value: 'State Board', label: 'State Board', icon: '📕' },
    { value: 'IB', label: 'International Baccalaureate', icon: '🌍' },
    { value: 'Cambridge', label: 'Cambridge (IGCSE)', icon: '🎓' },
];

const CLASSES = [
    { value: '6', label: 'Class 6', icon: '6️⃣' },
    { value: '7', label: 'Class 7', icon: '7️⃣' },
    { value: '8', label: 'Class 8', icon: '8️⃣' },
    { value: '9', label: 'Class 9', icon: '9️⃣' },
    { value: '10', label: 'Class 10', icon: '🔟' },
    { value: '11', label: 'Class 11', icon: '1️⃣1️⃣' },
    { value: '12', label: 'Class 12', icon: '1️⃣2️⃣' },
];

const LANGUAGES = [
    { value: 'English', label: 'English', icon: '🇬🇧' },
    { value: 'Hindi', label: 'Hindi', icon: '🇮🇳' },
    { value: 'Regional', label: 'Regional Language', icon: '🗣️' },
];

export default function SchoolDashboard() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [step, setStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [academicContext, setAcademicContext] = useState<any>(null);
    const [formData, setFormData] = useState({ class: '', board: '', language: 'English' });

    useEffect(() => {
        if (!loading && !user) router.push('/');
    }, [user, loading, router]);

    const handleSubmit = async () => {
        if (!formData.class || !formData.board) return;
        setIsProcessing(true);
        const context = {
            academic_level: 'school',
            class: formData.class,
            board: formData.board,
            language: formData.language,
            syllabus_authority: 'official',
            content_constraints: {
                follow_ncert: ['CBSE', 'State Board'].includes(formData.board),
                allow_out_of_syllabus: false,
                difficulty_ceiling: 'board_exam_level',
            },
            notes: 'Use only board-prescribed structure and terminology',
        };
        await new Promise(resolve => setTimeout(resolve, 1500));
        setAcademicContext(context);
        setIsProcessing(false);
        setStep(4);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white">
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-green-600/10 rounded-full blur-3xl animate-pulse"></div>
            </div>

            <header className="relative z-10 p-6 border-b border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="text-zinc-400 hover:text-white">←</Link>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">School Mode</h1>
                            <p className="text-sm text-zinc-500">Academic Context Engine</p>
                        </div>
                    </div>
                    {step < 4 && <span className="text-2xl font-bold text-green-500">{Math.round((step / 3) * 100)}%</span>}
                </div>
            </header>

            <main className="relative z-10 p-6">
                <div className="max-w-2xl mx-auto">
                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">🎓</span>
                                <h2 className="text-3xl font-bold">Which class are you in?</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {CLASSES.map((cls) => (
                                    <button key={cls.value} onClick={() => { setFormData(prev => ({ ...prev, class: cls.value })); setStep(2); }}
                                        className={`p-6 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.class === cls.value ? 'border-green-500 bg-green-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-green-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{cls.icon}</span>
                                        <span className="font-medium">{cls.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">📚</span>
                                <h2 className="text-3xl font-bold">Which board?</h2>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                {BOARDS.map((board) => (
                                    <button key={board.value} onClick={() => { setFormData(prev => ({ ...prev, board: board.value })); setStep(3); }}
                                        className={`p-6 rounded-2xl text-left border-2 hover:scale-[1.02] transition-all ${formData.board === board.value ? 'border-green-500 bg-green-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-green-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{board.icon}</span>
                                        <span className="font-medium">{board.label}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setStep(1)} className="w-full py-3 text-zinc-400 hover:text-white">← Back</button>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">🗣️</span>
                                <h2 className="text-3xl font-bold">Preferred language?</h2>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {LANGUAGES.map((lang) => (
                                    <button key={lang.value} onClick={() => setFormData(prev => ({ ...prev, language: lang.value }))}
                                        className={`p-6 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.language === lang.value ? 'border-green-500 bg-green-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-green-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{lang.icon}</span>
                                        <span className="font-medium text-sm">{lang.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setStep(2)} className="flex-1 py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Back</button>
                                <button onClick={handleSubmit} disabled={isProcessing} className="flex-1 py-3 bg-gradient-to-r from-green-600 to-emerald-500 text-white font-medium rounded-xl disabled:opacity-50">
                                    {isProcessing ? 'Processing...' : 'Continue →'}
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 4 && academicContext && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">✅</span>
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">Academic Context Ready!</h2>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">🎓</span>
                                    <p className="text-xs text-zinc-500">Class</p>
                                    <p className="font-bold text-lg">{academicContext.class}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">📚</span>
                                    <p className="text-xs text-zinc-500">Board</p>
                                    <p className="font-bold text-lg">{academicContext.board}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">🗣️</span>
                                    <p className="text-xs text-zinc-500">Language</p>
                                    <p className="font-bold text-lg">{academicContext.language}</p>
                                </div>
                            </div>
                            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6">
                                <h3 className="font-semibold text-green-400 mb-4">Generated Academic Context</h3>
                                <pre className="text-sm text-zinc-300 overflow-x-auto bg-black/50 p-4 rounded-xl">{JSON.stringify(academicContext, null, 2)}</pre>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Link href="/dashboard/papergrade" className="p-4 bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-xl text-center">
                                    <span className="text-2xl block mb-2">📝</span>
                                    <span className="font-medium">Papergrade</span>
                                </Link>
                                <Link href="/dashboard/upload" className="p-4 bg-gradient-to-br from-amber-600/20 to-orange-600/20 border border-amber-500/30 rounded-xl text-center">
                                    <span className="text-2xl block mb-2">🎯</span>
                                    <span className="font-medium">ParikshYantra</span>
                                </Link>
                            </div>
                            <button onClick={() => { setStep(1); setAcademicContext(null); }} className="w-full py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Edit Selection</button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
