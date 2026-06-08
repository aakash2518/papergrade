'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';

interface ParticipatedExam {
    id: string;
    code: string;
    title: string;
    teacherName: string;
    expiresAt: Date;
    shareResults: boolean;
    submission?: {
        id: string;
        submittedAt: Date;
        status: string;
        score?: number;
    };
}

export default function ParticipatedExamsPage() {
    const { user } = useAuth();
    const [exams, setExams] = useState<ParticipatedExam[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'date-new' | 'date-old' | 'alpha'>('date-new');
    const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'graded' | 'not-submitted'>('all');

    useEffect(() => {
        const fetchParticipatedExams = async () => {
            if (!user) return;

            try {
                // Fetch all submissions by this user
                const subsQuery = query(
                    collection(db, 'exam_submissions'),
                    where('studentId', '==', user.uid)
                );
                const subsSnapshot = await getDocs(subsQuery);

                const examCodes = new Set<string>();
                const submissionsByCode: Record<string, any> = {};

                subsSnapshot.forEach((doc) => {
                    const data = doc.data();
                    examCodes.add(data.examCode);
                    submissionsByCode[data.examCode] = {
                        id: doc.id,
                        submittedAt: data.submittedAt?.toDate() || new Date(),
                        status: data.status,
                        score: data.score
                    };
                });

                // Also check exams where user is in participants array
                const participantQuery = query(
                    collection(db, 'exams'),
                    where('participants', 'array-contains', user.uid)
                );
                const participantSnapshot = await getDocs(participantQuery);

                const examsList: ParticipatedExam[] = [];

                // Fetch exam details for submitted exams
                for (const code of Array.from(examCodes)) {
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
                            expiresAt: examData.expiresAt.toDate ? examData.expiresAt.toDate() : new Date(examData.expiresAt),
                            shareResults: examData.shareResults || false,
                            submission: submissionsByCode[code]
                        });
                    }
                }

                // Add participated exams without submission
                participantSnapshot.forEach((doc) => {
                    const examData = doc.data();
                    if (!examCodes.has(examData.code)) {
                        examsList.push({
                            id: doc.id,
                            code: examData.code,
                            title: examData.title,
                            teacherName: examData.teacherName,
                            expiresAt: examData.expiresAt.toDate ? examData.expiresAt.toDate() : new Date(examData.expiresAt),
                            shareResults: examData.shareResults || false
                        });
                    }
                });

                setExams(examsList);
            } catch (err) {
                console.error('Error fetching participated exams:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchParticipatedExams();
    }, [user]);

    // Filter and sort exams
    const filteredExams = useMemo(() => {
        let result = [...exams];

        // Search filter
        if (searchQuery.trim()) {
            result = result.filter(exam =>
                exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                exam.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                exam.teacherName.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Status filter
        if (filterStatus !== 'all') {
            result = result.filter(exam => {
                if (filterStatus === 'graded') return exam.submission?.status === 'graded';
                if (filterStatus === 'pending') return exam.submission?.status === 'pending';
                if (filterStatus === 'not-submitted') return !exam.submission;
                return true;
            });
        }

        // Sort
        switch (sortBy) {
            case 'date-new':
                result.sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
                break;
            case 'date-old':
                result.sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime());
                break;
            case 'alpha':
                result.sort((a, b) => a.title.localeCompare(b.title));
                break;
        }

        return result;
    }, [exams, searchQuery, sortBy, filterStatus]);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-yellow-400 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">
                        My Participated Exams
                    </h1>
                    <p className="text-zinc-400">View your exam history and results</p>
                </div>
                <Link
                    href="/dashboard/exam"
                    className="px-4 py-2 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 transition-colors border border-zinc-700"
                >
                    ← Back to Exam Center
                </Link>
            </div>

            {/* Search and Filter Bar */}
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                <div className="flex flex-col md:flex-row gap-4">
                    {/* Search Input */}
                    <div className="flex-1 relative">
                        <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by title, code, or teacher..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder:text-zinc-500 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 outline-none transition-all"
                        />
                    </div>

                    {/* Sort Dropdown */}
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white focus:border-yellow-500 outline-none cursor-pointer"
                    >
                        <option value="date-new">Newest First</option>
                        <option value="date-old">Oldest First</option>
                        <option value="alpha">Alphabetical</option>
                    </select>
                </div>

                {/* Status Filter Pills */}
                <div className="flex flex-wrap gap-2 mt-4">
                    {[
                        { value: 'all', label: 'All' },
                        { value: 'graded', label: 'Graded' },
                        { value: 'pending', label: 'Pending' },
                        { value: 'not-submitted', label: 'Not Submitted' }
                    ].map((status) => (
                        <button
                            key={status.value}
                            onClick={() => setFilterStatus(status.value as any)}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${filterStatus === status.value
                                ? status.value === 'graded'
                                    ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                                    : status.value === 'pending'
                                        ? 'bg-yellow-600/20 text-yellow-400 border border-yellow-500/30'
                                        : status.value === 'not-submitted'
                                            ? 'bg-red-600/20 text-red-400 border border-red-500/30'
                                            : 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700 hover:border-zinc-600'
                                }`}
                        >
                            {status.label}
                        </button>
                    ))}
                </div>

                <p className="text-zinc-500 text-sm mt-3">
                    Showing {filteredExams.length} of {exams.length} exams
                </p>
            </div>

            {/* Exams List */}
            {filteredExams.length === 0 ? (
                <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl p-12 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-yellow-600/20 to-blue-600/20 flex items-center justify-center">
                        <svg className="w-10 h-10 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-white mb-2">
                        {searchQuery || filterStatus !== 'all' ? 'No exams found' : 'No exams yet'}
                    </h2>
                    <p className="text-zinc-500 mb-6">
                        {searchQuery ? 'Try a different search term' : "You haven't participated in any exams yet."}
                    </p>
                    {!searchQuery && (
                        <Link
                            href="/dashboard/exam"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-600 to-yellow-500 text-black font-medium rounded-xl hover:from-yellow-500 hover:to-yellow-400 transition-all shadow-lg shadow-yellow-500/25"
                        >
                            Join an Exam
                        </Link>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredExams.map((exam) => {
                        const isExpired = new Date() > exam.expiresAt;

                        return (
                            <div
                                key={exam.id}
                                className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl p-6 hover:border-yellow-500/30 transition-all"
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <h3 className="text-xl font-semibold text-white">{exam.title}</h3>
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${isExpired
                                                ? 'bg-zinc-700 text-zinc-300'
                                                : 'bg-green-600/20 text-green-400 border border-green-500/30'
                                                }`}>
                                                {isExpired ? 'Ended' : '● Active'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm text-zinc-400">
                                            <span className="flex items-center gap-1">
                                                <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                                {exam.teacherName}
                                            </span>
                                            <span className="font-mono text-yellow-400/80 bg-yellow-500/10 px-2 py-0.5 rounded">
                                                {exam.code}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 flex-wrap">
                                        {/* Submission Status */}
                                        {exam.submission ? (
                                            <div className="flex items-center gap-3">
                                                {exam.submission.score !== undefined && (
                                                    <div className="text-center px-3">
                                                        <p className="text-2xl font-bold text-white">{exam.submission.score}</p>
                                                        <p className="text-xs text-zinc-500">score</p>
                                                    </div>
                                                )}
                                                <div className={`px-3 py-1.5 rounded-lg text-sm font-medium ${exam.submission.status === 'graded'
                                                    ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                                                    : 'bg-yellow-600/20 text-yellow-400 border border-yellow-500/30'
                                                    }`}>
                                                    {exam.submission.status === 'graded' ? '✓ Graded' : '⏳ Pending'}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="px-3 py-1.5 rounded-lg text-sm font-medium bg-red-600/10 text-red-400 border border-red-500/20">
                                                Not Submitted
                                            </span>
                                        )}

                                        {/* View Results Button */}
                                        {exam.shareResults && exam.submission?.status === 'graded' && (
                                            <Link
                                                href={`/dashboard/exam/${exam.code}/results`}
                                                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-500 hover:to-blue-400 transition-colors flex items-center gap-2 shadow-lg shadow-blue-500/20"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                                </svg>
                                                View Results
                                            </Link>
                                        )}

                                        {/* Resume Exam Button */}
                                        {!isExpired && !exam.submission && (
                                            <Link
                                                href={`/dashboard/exam/${exam.code}`}
                                                className="px-4 py-2 bg-gradient-to-r from-yellow-600 to-yellow-500 text-black font-medium rounded-lg hover:from-yellow-500 hover:to-yellow-400 transition-colors shadow-lg shadow-yellow-500/20"
                                            >
                                                Resume Exam →
                                            </Link>
                                        )}
                                    </div>
                                </div>

                                {/* Results not shared message */}
                                {!exam.shareResults && exam.submission?.status === 'graded' && (
                                    <div className="mt-4 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
                                        <p className="text-sm text-zinc-400 flex items-center gap-2">
                                            <svg className="w-4 h-4 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                            </svg>
                                            Results will be available once your teacher shares them.
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
