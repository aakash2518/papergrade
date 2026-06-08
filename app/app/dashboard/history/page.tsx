'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

interface Evaluation {
    id: string;
    taskId: string;
    mode: string;
    createdAt: string;
    pdfPath: string | null;
    pdfUrl: string | null;
    isMock: boolean;
    summary: string;
    subject?: string;
}

const modeLabels: Record<string, { label: string; color: string }> = {
    'A': { label: 'Auto Answer', color: 'bg-blue-600' },
    'B': { label: 'Full Evaluation', color: 'bg-green-600' },
    'C': { label: 'Report Generator', color: 'bg-purple-600' },
    'exam': { label: 'Exam', color: 'bg-emerald-600' },
};

export default function HistoryPage() {
    const { user } = useAuth();
    const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // Search and filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const fetchHistory = async () => {
            try {
                const res = await fetch(`/api/history?userId=${user.uid}`);
                const data = await res.json();

                if (res.ok) {
                    // Extract subject from summary or use mode label
                    const evalsWithSubject = data.evaluations.map((e: Evaluation) => {
                        // Try to detect subject from summary
                        const summaryLower = e.summary.toLowerCase();
                        let subject = 'Evaluation';

                        if (summaryLower.includes('math') || summaryLower.includes('algebra') || summaryLower.includes('calculus')) {
                            subject = 'Mathematics';
                        } else if (summaryLower.includes('physics')) {
                            subject = 'Physics';
                        } else if (summaryLower.includes('chemistry')) {
                            subject = 'Chemistry';
                        } else if (summaryLower.includes('biology')) {
                            subject = 'Biology';
                        } else if (summaryLower.includes('english') || summaryLower.includes('grammar')) {
                            subject = 'English';
                        } else if (summaryLower.includes('history')) {
                            subject = 'History';
                        } else if (summaryLower.includes('geography')) {
                            subject = 'Geography';
                        } else if (summaryLower.includes('computer') || summaryLower.includes('programming')) {
                            subject = 'Computer Science';
                        } else if (summaryLower.includes('economics')) {
                            subject = 'Economics';
                        }

                        return { ...e, subject };
                    });
                    setEvaluations(evalsWithSubject);
                } else {
                    setError(data.error);
                }
            } catch (e: any) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [user?.uid]);

    // Filter evaluations based on search and date
    const filteredEvaluations = useMemo(() => {
        return evaluations.filter(evaluation => {
            // Search filter
            const searchLower = searchQuery.toLowerCase();
            const matchesSearch = !searchQuery ||
                evaluation.subject?.toLowerCase().includes(searchLower) ||
                evaluation.summary.toLowerCase().includes(searchLower) ||
                evaluation.taskId.toLowerCase().includes(searchLower) ||
                modeLabels[evaluation.mode]?.label.toLowerCase().includes(searchLower);

            // Date filter
            const evalDate = new Date(evaluation.createdAt);
            const now = new Date();
            let matchesDate = true;

            if (dateFilter === 'today') {
                matchesDate = evalDate.toDateString() === now.toDateString();
            } else if (dateFilter === 'week') {
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                matchesDate = evalDate >= weekAgo;
            } else if (dateFilter === 'month') {
                const monthAgo = new Date();
                monthAgo.setMonth(monthAgo.getMonth() - 1);
                matchesDate = evalDate >= monthAgo;
            }

            return matchesSearch && matchesDate;
        });
    }, [evaluations, searchQuery, dateFilter]);

    const toggleExpand = (id: string) => {
        setExpandedId(expandedId === id ? null : id);
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <p className="text-zinc-400">Please log in to view your history.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <p className="text-red-500">Error: {error}</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">Evaluation History</h1>
                <Link
                    href="/dashboard/upload"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                    + New Evaluation
                </Link>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                {/* Search Bar */}
                <div className="flex-1 relative">
                    <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search by subject, content..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                    />
                </div>

                {/* Date Filter */}
                <div className="flex gap-2">
                    {[
                        { key: 'all', label: 'All' },
                        { key: 'today', label: 'Today' },
                        { key: 'week', label: 'This Week' },
                        { key: 'month', label: 'This Month' },
                    ].map((filter) => (
                        <button
                            key={filter.key}
                            onClick={() => setDateFilter(filter.key as any)}
                            className={`px-3 py-2 text-sm rounded-lg transition-colors ${dateFilter === filter.key
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                                }`}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Results Count */}
            {searchQuery || dateFilter !== 'all' ? (
                <p className="text-sm text-zinc-500">
                    Showing {filteredEvaluations.length} of {evaluations.length} evaluations
                </p>
            ) : null}

            {evaluations.length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
                    <div className="text-4xl mb-4">📄</div>
                    <h3 className="text-lg font-medium text-white mb-2">No evaluations yet</h3>
                    <p className="text-zinc-400 mb-4">Upload a document to get started with AI-powered analysis.</p>
                    <Link
                        href="/dashboard/upload"
                        className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        Start First Evaluation
                    </Link>
                </div>
            ) : filteredEvaluations.length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
                    <div className="text-4xl mb-4">🔍</div>
                    <h3 className="text-lg font-medium text-white mb-2">No results found</h3>
                    <p className="text-zinc-400 mb-4">Try adjusting your search or filters.</p>
                    <button
                        onClick={() => { setSearchQuery(''); setDateFilter('all'); }}
                        className="text-blue-500 hover:text-blue-400 font-medium"
                    >
                        Clear filters
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredEvaluations.map((evaluation) => {
                        const modeInfo = modeLabels[evaluation.mode] || { label: evaluation.mode, color: 'bg-zinc-600' };
                        const date = new Date(evaluation.createdAt);
                        const isExpanded = expandedId === evaluation.id;

                        return (
                            <div
                                key={evaluation.id}
                                className={`bg-zinc-900 border rounded-xl overflow-hidden transition-all duration-300 ${isExpanded ? 'border-blue-500 shadow-lg shadow-blue-500/10' : 'border-zinc-800 hover:border-zinc-700'
                                    }`}
                            >
                                {/* Header - Clickable */}
                                <button
                                    onClick={() => toggleExpand(evaluation.id)}
                                    className="w-full p-5 text-left hover:bg-zinc-800/50 transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className={`px-2 py-0.5 rounded text-xs font-medium text-white ${modeInfo.color}`}>
                                                    {modeInfo.label}
                                                </span>
                                                {evaluation.subject && evaluation.subject !== 'Evaluation' && (
                                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-zinc-700 text-zinc-300">
                                                        {evaluation.subject}
                                                    </span>
                                                )}
                                                {evaluation.isMock && (
                                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-yellow-600 text-white">
                                                        Demo
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-sm text-zinc-400 mb-1">
                                                {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>

                                            <p className={`text-zinc-300 text-sm ${isExpanded ? '' : 'line-clamp-2'}`}>
                                                {isExpanded ? '' : (
                                                    <>
                                                        {evaluation.summary.substring(0, 150)}
                                                        {evaluation.summary.length > 150 ? '...' : ''}
                                                    </>
                                                )}
                                            </p>

                                            {!isExpanded && (
                                                <p className="text-xs text-zinc-500 mt-2 font-mono">
                                                    ID: {evaluation.taskId.substring(0, 8)}...
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3">
                                            {evaluation.pdfUrl && (
                                                <a
                                                    href={evaluation.pdfUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                                                >
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.5l5 5V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                    PDF
                                                </a>
                                            )}
                                            <svg
                                                className={`w-5 h-5 text-zinc-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </button>

                                {/* Expanded Content */}
                                {isExpanded && (
                                    <div className="border-t border-zinc-800 p-5 bg-zinc-950/50 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div className="space-y-4">
                                            <div>
                                                <h4 className="text-xs text-zinc-500 uppercase font-medium mb-2">Full Evaluation</h4>
                                                <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 max-h-96 overflow-y-auto">
                                                    <p className="text-zinc-300 text-sm whitespace-pre-wrap leading-relaxed">
                                                        {evaluation.summary}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                                                <p className="text-xs text-zinc-500 font-mono">
                                                    Task ID: {evaluation.taskId}
                                                </p>
                                                <div className="flex gap-2">
                                                    {evaluation.pdfUrl && (
                                                        <a
                                                            href={evaluation.pdfUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.5l5 5V19a2 2 0 01-2 2z" />
                                                            </svg>
                                                            Download PDF
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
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
