'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

const EXAM_CATEGORIES = [
    { value: 'engineering', label: 'Engineering', icon: '⚙️', exams: ['JEE Main', 'JEE Advanced', 'BITSAT', 'VITEEE', 'MHT CET'] },
    { value: 'medical', label: 'Medical', icon: '🩺', exams: ['NEET UG', 'AIIMS', 'JIPMER', 'NEET PG'] },
    { value: 'law', label: 'Law', icon: '⚖️', exams: ['CLAT', 'AILET', 'LSAT India'] },
    { value: 'management', label: 'Management', icon: '📊', exams: ['CAT', 'XAT', 'GMAT', 'MAT', 'SNAP'] },
    { value: 'civil_services', label: 'Civil Services', icon: '🏛️', exams: ['UPSC CSE', 'State PSC', 'SSC CGL'] },
    { value: 'banking', label: 'Banking', icon: '🏦', exams: ['IBPS PO', 'SBI PO', 'RBI Grade B'] },
    { value: 'study_abroad', label: 'Study Abroad', icon: '✈️', exams: ['GRE', 'GMAT', 'SAT', 'IELTS', 'TOEFL'] },
    { value: 'defence', label: 'Defence', icon: '🎖️', exams: ['NDA', 'CDS', 'AFCAT'] },
];

const DIFFICULTY_LEVELS = [
    { value: 'beginner', label: 'Beginner', icon: '🌱' },
    { value: 'intermediate', label: 'Intermediate', icon: '📈' },
    { value: 'advanced', label: 'Advanced', icon: '🚀' },
];

export default function EntranceDashboard() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [step, setStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [entranceContext, setEntranceContext] = useState<any>(null);
    const [formData, setFormData] = useState({ category: '', exam: '', difficulty: '' });
    const [selectedCategory, setSelectedCategory] = useState<any>(null);

    useEffect(() => {
        if (!loading && !user) router.push('/');
    }, [user, loading, router]);

    const handleSubmit = async () => {
        if (!formData.category || !formData.exam || !formData.difficulty) return;
        setIsProcessing(true);
        const context = {
            academic_level: 'entrance_exam',
            category: formData.category,
            exam_name: formData.exam,
            difficulty: formData.difficulty,
            syllabus_authority: 'official',
            content_constraints: {
                follow_official_syllabus: true,
                include_previous_years: true,
                difficulty_ceiling: formData.difficulty === 'advanced' ? 'exam_level' : 'moderate',
            },
            notes: `Prepare for ${formData.exam} with ${formData.difficulty} level content.`,
        };
        await new Promise(resolve => setTimeout(resolve, 1500));
        setEntranceContext(context);
        setIsProcessing(false);
        setStep(4);
    };

    if (loading) {
        return <div className="min-h-screen bg-black flex items-center justify-center"><div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div></div>;
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white">
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse"></div>
            </div>

            <header className="relative z-10 p-6 border-b border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="text-zinc-400 hover:text-white">←</Link>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Entrance Exam Mode</h1>
                            <p className="text-sm text-zinc-500">Competitive Exam Context Engine</p>
                        </div>
                    </div>
                    {step < 4 && <span className="text-2xl font-bold text-purple-500">{Math.round((step / 3) * 100)}%</span>}
                </div>
            </header>

            <main className="relative z-10 p-6">
                <div className="max-w-3xl mx-auto">
                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">🎯</span>
                                <h2 className="text-3xl font-bold">What are you preparing for?</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {EXAM_CATEGORIES.map((category) => (
                                    <button key={category.value} onClick={() => { setSelectedCategory(category); setFormData(prev => ({ ...prev, category: category.value })); setStep(2); }}
                                        className={`p-5 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.category === category.value ? 'border-purple-500 bg-purple-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-purple-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{category.icon}</span>
                                        <span className="font-medium text-sm">{category.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && selectedCategory && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">{selectedCategory.icon}</span>
                                <h2 className="text-3xl font-bold">Which exam?</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {selectedCategory.exams.map((exam: string) => (
                                    <button key={exam} onClick={() => { setFormData(prev => ({ ...prev, exam })); setStep(3); }}
                                        className={`p-5 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.exam === exam ? 'border-purple-500 bg-purple-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-purple-500/50'}`}>
                                        <span className="font-medium">{exam}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setStep(1)} className="w-full py-3 text-zinc-400 hover:text-white">← Back</button>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">📊</span>
                                <h2 className="text-3xl font-bold">Your preparation level?</h2>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {DIFFICULTY_LEVELS.map((level) => (
                                    <button key={level.value} onClick={() => setFormData(prev => ({ ...prev, difficulty: level.value }))}
                                        className={`p-6 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.difficulty === level.value ? 'border-purple-500 bg-purple-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-purple-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{level.icon}</span>
                                        <span className="font-medium">{level.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setStep(2)} className="flex-1 py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Back</button>
                                <button onClick={handleSubmit} disabled={!formData.difficulty || isProcessing} className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-medium rounded-xl disabled:opacity-50">
                                    {isProcessing ? 'Processing...' : 'Generate Context →'}
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 4 && entranceContext && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">🚀</span>
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Exam Context Ready!</h2>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">{selectedCategory?.icon}</span>
                                    <p className="text-xs text-zinc-500">Category</p>
                                    <p className="font-bold">{selectedCategory?.label}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">📝</span>
                                    <p className="text-xs text-zinc-500">Exam</p>
                                    <p className="font-bold">{entranceContext.exam_name}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">📊</span>
                                    <p className="text-xs text-zinc-500">Level</p>
                                    <p className="font-bold capitalize">{entranceContext.difficulty}</p>
                                </div>
                            </div>
                            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6">
                                <h3 className="font-semibold text-purple-400 mb-4">Generated Exam Context</h3>
                                <pre className="text-sm text-zinc-300 overflow-x-auto bg-black/50 p-4 rounded-xl">{JSON.stringify(entranceContext, null, 2)}</pre>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Link href="/dashboard/papergrade" className="p-4 bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-xl text-center">
                                    <span className="text-2xl block mb-2">📝</span>
                                    <span className="font-medium">Papergrade</span>
                                </Link>
                                <Link href="/dashboard/upload" className="p-4 bg-gradient-to-br from-amber-600/20 to-orange-600/20 border border-amber-500/30 rounded-xl text-center">
                                    <span className="text-2xl block mb-2">🎯</span>
                                    <span className="font-medium">Mock Tests</span>
                                </Link>
                            </div>
                            <button onClick={() => { setStep(1); setEntranceContext(null); setSelectedCategory(null); }} className="w-full py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Start Over</button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
