'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';

interface Exam {
    id: string;
    code: string;
    title: string;
    expiresAt: Date;
    createdAt?: Date;
    status: string;
    participants: string[];
}

export default function MyExamsPage() {
    const { user } = useAuth();
    const [exams, setExams] = useState<Exam[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'date-new' | 'date-old' | 'alpha'>('date-new');
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'ended'>('all');

    useEffect(() => {
        const fetchExams = async () => {
            if (!user) return;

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
                        createdAt: data.createdAt?.toDate?.() || new Date(),
                        status: data.status,
                        participants: data.participants || []
                    });
                });

                setExams(examList);
            } catch (err) {
                console.error('Error fetching exams:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchExams();
    }, [user]);

    // Filter and sort exams
    const filteredExams = useMemo(() => {
        let result = [...exams];

        // Search filter
        if (searchQuery.trim()) {
            result = result.filter(exam =>
                exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                exam.code.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Status filter
        if (filterStatus !== 'all') {
            result = result.filter(exam => {
                const isExpired = new Date() > exam.expiresAt;
                return filterStatus === 'active' ? !isExpired : isExpired;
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
                        My Created Exams
                    </h1>
                    <p className="text-zinc-400">Manage all your created exams</p>
                </div>
                <Link
                    href="/dashboard/exam/create"
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl font-medium hover:from-blue-500 hover:to-blue-400 transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Create New Exam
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
                            placeholder="Search by title or code..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder:text-zinc-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>

                    {/* Sort Dropdown */}
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white focus:border-blue-500 outline-none cursor-pointer"
                    >
                        <option value="date-new">Newest First</option>
                        <option value="date-old">Oldest First</option>
                        <option value="alpha">Alphabetical</option>
                    </select>

                    {/* Status Filter */}
                    <div className="flex gap-2">
                        {['all', 'active', 'ended'].map((status) => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status as any)}
                                className={`px-4 py-3 rounded-xl font-medium capitalize transition-all ${filterStatus === status
                                    ? status === 'active'
                                        ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                                        : status === 'ended'
                                            ? 'bg-zinc-700 text-zinc-300 border border-zinc-600'
                                            : 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                    : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700 hover:border-zinc-600'
                                    }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Results count */}
                <p className="text-zinc-500 text-sm mt-3">
                    Showing {filteredExams.length} of {exams.length} exams
                </p>
            </div>

            {/* Exams Grid */}
            {filteredExams.length === 0 ? (
                <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl p-12 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-600/20 to-yellow-600/20 flex items-center justify-center">
                        <svg className="w-10 h-10 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-white mb-2">
                        {searchQuery ? 'No exams found' : 'No exams yet'}
                    </h2>
                    <p className="text-zinc-500 mb-6">
                        {searchQuery ? 'Try a different search term' : 'Create your first exam to get started.'}
                    </p>
                    {!searchQuery && (
                        <Link
                            href="/dashboard/exam/create"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-500 hover:to-blue-400 transition-all shadow-lg shadow-blue-500/25"
                        >
                            Create Exam
                        </Link>
                    )}
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredExams.map((exam) => {
                        const isExpired = new Date() > exam.expiresAt;
                        return (
                            <Link
                                key={exam.id}
                                href={`/dashboard/exam/${exam.code}/manage`}
                                className="group bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl p-6 hover:border-blue-500/50 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className={`px-3 py-1 rounded-full text-xs font-medium ${isExpired
                                        ? 'bg-zinc-700 text-zinc-300'
                                        : 'bg-green-600/20 text-green-400 border border-green-500/30'
                                        }`}>
                                        {isExpired ? 'Ended' : '● Active'}
                                    </div>
                                    <span className="font-mono text-yellow-400/80 text-sm bg-yellow-500/10 px-2 py-1 rounded">
                                        {exam.code}
                                    </span>
                                </div>

                                <h3 className="text-lg font-semibold text-white mb-3 group-hover:text-blue-400 transition-colors line-clamp-2">
                                    {exam.title}
                                </h3>

                                <div className="flex items-center gap-4 text-sm text-zinc-400">
                                    <span className="flex items-center gap-1.5">
                                        <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                        <span className="text-white font-medium">{exam.participants.length}</span> students
                                    </span>
                                </div>

                                <div className="mt-4 pt-4 border-t border-zinc-700/50 flex items-center justify-between">
                                    <span className="text-xs text-zinc-500">
                                        {isExpired ? 'Ended' : 'Expires'} {exam.expiresAt.toLocaleDateString()}
                                    </span>
                                    <div className="flex items-center gap-1 text-blue-400 text-sm font-medium group-hover:gap-2 transition-all">
                                        Manage
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
