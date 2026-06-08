'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

const COLLEGE_TYPES = [
    { value: 'ug', label: 'Undergraduate (UG)', icon: '🎓', desc: 'B.Tech, B.Sc, BA, B.Com' },
    { value: 'pg', label: 'Postgraduate (PG)', icon: '📚', desc: 'M.Tech, M.Sc, MA, MBA' },
    { value: 'phd', label: 'Doctorate (PhD)', icon: '🔬', desc: 'Research & Doctoral' },
];

const STREAMS = [
    { value: 'engineering', label: 'Engineering', icon: '⚙️' },
    { value: 'science', label: 'Science', icon: '🔬' },
    { value: 'commerce', label: 'Commerce', icon: '📊' },
    { value: 'arts', label: 'Arts', icon: '🎨' },
    { value: 'medical', label: 'Medical', icon: '🩺' },
    { value: 'law', label: 'Law', icon: '⚖️' },
    { value: 'management', label: 'Management', icon: '💼' },
    { value: 'other', label: 'Other', icon: '📖' },
];

const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export default function CollegeDashboard() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [step, setStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [collegeContext, setCollegeContext] = useState<any>(null);
    const [formData, setFormData] = useState({ degreeType: '', stream: '', semester: '' });

    useEffect(() => {
        if (!loading && !user) router.push('/');
    }, [user, loading, router]);

    const handleSubmit = async () => {
        if (!formData.degreeType || !formData.stream || !formData.semester) return;
        setIsProcessing(true);
        const context = {
            academic_level: 'college',
            degree_type: formData.degreeType,
            stream: formData.stream,
            semester: formData.semester,
            syllabus_authority: 'university',
            content_constraints: {
                follow_university_syllabus: true,
                include_reference_books: true,
                difficulty_ceiling: 'university_exam_level',
            },
            notes: `College ${formData.degreeType.toUpperCase()} student in ${formData.stream}, Semester ${formData.semester}.`,
        };
        await new Promise(resolve => setTimeout(resolve, 1500));
        setCollegeContext(context);
        setIsProcessing(false);
        setStep(4);
    };

    if (loading) {
        return <div className="min-h-screen bg-black flex items-center justify-center"><div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>;
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white">
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl animate-pulse"></div>
            </div>

            <header className="relative z-10 p-6 border-b border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="text-zinc-400 hover:text-white">←</Link>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">College Mode</h1>
                            <p className="text-sm text-zinc-500">University Context Engine</p>
                        </div>
                    </div>
                    {step < 4 && <span className="text-2xl font-bold text-blue-500">{Math.round((step / 3) * 100)}%</span>}
                </div>
            </header>

            <main className="relative z-10 p-6">
                <div className="max-w-2xl mx-auto">
                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">🏛️</span>
                                <h2 className="text-3xl font-bold">What degree are you pursuing?</h2>
                            </div>
                            <div className="space-y-4">
                                {COLLEGE_TYPES.map((type) => (
                                    <button key={type.value} onClick={() => { setFormData(prev => ({ ...prev, degreeType: type.value })); setStep(2); }}
                                        className={`w-full p-6 rounded-2xl text-left border-2 hover:scale-[1.01] transition-all flex items-center gap-4 ${formData.degreeType === type.value ? 'border-blue-500 bg-blue-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-blue-500/50'}`}>
                                        <span className="text-4xl">{type.icon}</span>
                                        <div>
                                            <span className="font-medium text-lg block">{type.label}</span>
                                            <span className="text-sm text-zinc-400">{type.desc}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">📘</span>
                                <h2 className="text-3xl font-bold">What's your stream?</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {STREAMS.map((stream) => (
                                    <button key={stream.value} onClick={() => { setFormData(prev => ({ ...prev, stream: stream.value })); setStep(3); }}
                                        className={`p-5 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.stream === stream.value ? 'border-blue-500 bg-blue-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-blue-500/50'}`}>
                                        <span className="text-3xl mb-2 block">{stream.icon}</span>
                                        <span className="font-medium text-sm">{stream.label}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setStep(1)} className="w-full py-3 text-zinc-400 hover:text-white">← Back</button>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">📅</span>
                                <h2 className="text-3xl font-bold">Which semester?</h2>
                            </div>
                            <div className="grid grid-cols-4 gap-4">
                                {SEMESTERS.map((sem) => (
                                    <button key={sem} onClick={() => setFormData(prev => ({ ...prev, semester: sem }))}
                                        className={`p-4 rounded-2xl text-center border-2 hover:scale-[1.02] transition-all ${formData.semester === sem ? 'border-blue-500 bg-blue-600/20' : 'border-zinc-800 bg-zinc-900/50 hover:border-blue-500/50'}`}>
                                        <span className="font-medium">Sem {sem}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setStep(2)} className="flex-1 py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Back</button>
                                <button onClick={handleSubmit} disabled={!formData.semester || isProcessing} className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium rounded-xl disabled:opacity-50">
                                    {isProcessing ? 'Processing...' : 'Continue →'}
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 4 && collegeContext && (
                        <div className="space-y-8 animate-in fade-in">
                            <div className="text-center space-y-4">
                                <span className="text-6xl">✅</span>
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">College Context Ready!</h2>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">🎓</span>
                                    <p className="text-xs text-zinc-500">Degree</p>
                                    <p className="font-bold uppercase">{collegeContext.degree_type}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">📘</span>
                                    <p className="text-xs text-zinc-500">Stream</p>
                                    <p className="font-bold capitalize">{collegeContext.stream}</p>
                                </div>
                                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 text-center">
                                    <span className="text-3xl block mb-2">📅</span>
                                    <p className="text-xs text-zinc-500">Semester</p>
                                    <p className="font-bold">{collegeContext.semester}</p>
                                </div>
                            </div>
                            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6">
                                <h3 className="font-semibold text-blue-400 mb-4">Generated College Context</h3>
                                <pre className="text-sm text-zinc-300 overflow-x-auto bg-black/50 p-4 rounded-xl">{JSON.stringify(collegeContext, null, 2)}</pre>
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
                            <button onClick={() => { setStep(1); setCollegeContext(null); }} className="w-full py-3 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white">← Edit Selection</button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
