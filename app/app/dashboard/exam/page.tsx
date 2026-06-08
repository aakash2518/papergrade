'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

interface Exam {
    id: string;
    code: string;
    title: string;
    expiresAt: Date;
    participants: string[];
}

interface ParticipatedExam {
    id: string;
    code: string;
    title: string;
    teacherName: string;
    status?: string;
}

export default function ExamPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [joinCode, setJoinCode] = useState('');
    const [error, setError] = useState('');
    const [recentExams, setRecentExams] = useState<Exam[]>([]);
    const [participatedExams, setParticipatedExams] = useState<ParticipatedExam[]>([]);
    const [loadingCreated, setLoadingCreated] = useState(true);
    const [loadingParticipated, setLoadingParticipated] = useState(true);

    // Fetch recent created exams
    useEffect(() => {
        const fetchRecentExams = async () => {
            if (!user) {
                setLoadingCreated(false);
                return;
            }

            try {
                const examQuery = query(
                    collection(db, 'exams'),
                    where('teacherId', '==', user.uid)
                );
                const snapshot = await getDocs(examQuery);
                const examList: Exam[] = [];

                snapshot.forEach((doc) => {
                    const data = doc.data();
                    examList.push({
                        id: doc.id,
                        code: data.code,
                        title: data.title,
                        expiresAt: data.expiresAt.toDate ? data.expiresAt.toDate() : new Date(data.expiresAt),
                        participants: data.participants || []
                    });
                });

                // Sort by date and take last 3
                examList.sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
                setRecentExams(examList.slice(0, 3));
            } catch (err) {
                console.error('Error fetching exams:', err);
            } finally {
                setLoadingCreated(false);
            }
        };

        fetchRecentExams();
    }, [user]);

    // Fetch participated exams
    useEffect(() => {
        const fetchParticipatedExams = async () => {
            if (!user) {
                setLoadingParticipated(false);
                return;
            }

            try {
                // Fetch submissions
                const subsQuery = query(
                    collection(db, 'exam_submissions'),
                    where('studentId', '==', user.uid)
                );
                const subsSnapshot = await getDocs(subsQuery);

                const examCodes = new Set<string>();
                const statusByCode: Record<string, string> = {};

                subsSnapshot.forEach((doc) => {
                    const data = doc.data();
                    examCodes.add(data.examCode);
                    statusByCode[data.examCode] = data.status;
                });

                // Also check exams where user is participant
                const participantQuery = query(
                    collection(db, 'exams'),
                    where('participants', 'array-contains', user.uid)
                );
                const participantSnapshot = await getDocs(participantQuery);

                participantSnapshot.forEach((doc) => {
                    examCodes.add(doc.data().code);
                });

                // Fetch exam details
                const examsList: ParticipatedExam[] = [];
                for (const code of Array.from(examCodes).slice(0, 3)) {
                    const examQuery = query(
                        collection(db, 'exams'),
                        where('code', '==', code)
                    );
                    const examSnapshot = await getDocs(examQuery);

                    if (!examSnapshot.empty) {
                        const examDoc = examSnapshot.docs[0];
                        const examData = examDoc.data();
                        examsList.push({
                            id: examDoc.id,
                            code: examData.code,
                            title: examData.title,
                            teacherName: examData.teacherName,
                            status: statusByCode[code]
                        });
                    }
                }

                setParticipatedExams(examsList);
            } catch (err) {
                console.error('Error fetching participated exams:', err);
            } finally {
                setLoadingParticipated(false);
            }
        };

        fetchParticipatedExams();
    }, [user]);

    const handleJoinExam = (e: React.FormEvent) => {
        e.preventDefault();
        if (!joinCode.trim()) {
            setError('Please enter an exam code');
            return;
        }
        router.push(`/dashboard/exam/${joinCode.toUpperCase()}`);
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-4xl font-bold text-white mb-2">Exam Center</h1>
                <p className="text-zinc-400">Create exams for your students or join an existing exam</p>
            </div>

            {/* Options Grid */}
            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {/* Create Exam Card */}
                <Link
                    href="/dashboard/exam/create"
                    className="group bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-blue-500/50 hover:bg-zinc-800/80 transition-all duration-300 hover:scale-[1.02]"
                >
                    <div className="space-y-4">
                        {/* Icon */}
                        <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                        </div>

                        {/* Content */}
                        <div>
                            <h2 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">Create Exam</h2>
                            <p className="text-zinc-500 text-sm">
                                Upload question paper, set duration, share code
                            </p>
                        </div>

                        {/* Arrow */}
                        <div className="flex items-center gap-2 text-blue-400 text-sm group-hover:gap-3 transition-all">
                            Get Started
                            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </div>
                    </div>
                </Link>

                {/* Join Exam Card */}
                <div className="group bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-emerald-500/50 transition-all duration-300">
                    <div className="space-y-4">
                        {/* Icon */}
                        <div className="w-14 h-14 rounded-xl bg-emerald-600 flex items-center justify-center group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                            </svg>
                        </div>

                        {/* Content */}
                        <div>
                            <h2 className="text-xl font-bold text-white mb-1">Join Exam</h2>
                            <p className="text-zinc-500 text-sm">
                                Enter your exam code to start
                            </p>
                        </div>

                        {/* Join Form */}
                        <form onSubmit={handleJoinExam} className="space-y-3">
                            <input
                                type="text"
                                value={joinCode}
                                onChange={(e) => {
                                    setJoinCode(e.target.value.toUpperCase());
                                    setError('');
                                }}
                                placeholder="EXAM CODE"
                                maxLength={6}
                                className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-center text-lg font-mono tracking-widest placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all duration-200"
                            />
                            {error && (
                                <p className="text-red-400 text-sm text-center">{error}</p>
                            )}
                            <button
                                type="submit"
                                className="w-full py-3 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-500 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                            >
                                Join Exam
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* My Created Exams Section */}
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">My Created Exams</h2>
                    <Link
                        href="/dashboard/exam/my-exams"
                        className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                        View All →
                    </Link>
                </div>

                {loadingCreated ? (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : recentExams.length === 0 ? (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 text-center">
                        <p className="text-zinc-500">You haven't created any exams yet.</p>
                        <Link
                            href="/dashboard/exam/create"
                            className="text-blue-400 hover:text-blue-300 text-sm mt-2 inline-block"
                        >
                            Create your first exam →
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {recentExams.map((exam) => {
                            const isExpired = new Date() > exam.expiresAt;
                            return (
                                <Link
                                    key={exam.id}
                                    href={`/dashboard/exam/${exam.code}/manage`}
                                    className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 hover:border-zinc-600 transition-all flex items-center justify-between group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center">
                                            <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h3 className="text-white font-medium group-hover:text-blue-400 transition-colors">{exam.title}</h3>
                                            <p className="text-zinc-500 text-sm">Code: {exam.code} • {exam.participants.length} students</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${isExpired ? 'bg-zinc-700 text-zinc-300' : 'bg-green-600/20 text-green-400'}`}>
                                            {isExpired ? 'Ended' : 'Active'}
                                        </span>
                                        <svg className="w-5 h-5 text-zinc-600 group-hover:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* My Participated Exams Section */}
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">My Participated Exams</h2>
                    <Link
                        href="/dashboard/exam/participated"
                        className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                        View All →
                    </Link>
                </div>

                {loadingParticipated ? (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : participatedExams.length === 0 ? (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 text-center">
                        <p className="text-zinc-500">You haven't participated in any exams yet.</p>
                        <p className="text-zinc-600 text-sm mt-1">Join an exam using a code above!</p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {participatedExams.map((exam) => (
                            <Link
                                key={exam.id}
                                href={`/dashboard/exam/${exam.code}/results`}
                                className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 hover:border-zinc-600 transition-all flex items-center justify-between group"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-600/20 flex items-center justify-center">
                                        <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-white font-medium group-hover:text-emerald-400 transition-colors">{exam.title}</h3>
                                        <p className="text-zinc-500 text-sm">By {exam.teacherName}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${exam.status === 'graded'
                                        ? 'bg-green-600/20 text-green-400'
                                        : 'bg-yellow-600/20 text-yellow-400'
                                        }`}>
                                        {exam.status === 'graded' ? 'Graded' : 'Pending'}
                                    </span>
                                    <svg className="w-5 h-5 text-zinc-600 group-hover:text-emerald-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
