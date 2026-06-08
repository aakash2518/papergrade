'use client';

import { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import FingerprintJS from '@fingerprintjs/fingerprintjs';
import { claimCredits } from '@/app/actions/credits';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

interface EvalItem {
    id: string;
    mode: string;
    createdAt: any;
    result?: any;
}

export default function Dashboard() {
    const [credits, setCredits] = useState<number | null>(null);
    const [totalEvals, setTotalEvals] = useState<number>(0);
    const [avgScore, setAvgScore] = useState<number | null>(null);
    const [recentEvals, setRecentEvals] = useState<EvalItem[]>([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [fingerprint, setFingerprint] = useState('');
    const [claimMsg, setClaimMsg] = useState('');
    const [userName, setUserName] = useState('');
    const { user, loading: authLoading } = useAuth();

    useEffect(() => {
        if (authLoading || !user) return;

        const init = async () => {
            // Derive display name from Firebase User
            const name = user.displayName || user.email?.split('@')[0] || 'User';
            setUserName(name);

            // 1. Get Credits from Firebase
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                setCredits(userDoc.data()?.credits || 0);
            } else {
                setCredits(0);
            }

            // 2. Get Evaluations stats from Firebase
            try {
                const evalsQuery = query(
                    collection(db, 'evaluations'),
                    where('userId', '==', user.uid)
                );
                const evalsSnapshot = await getDocs(evalsQuery);
                setTotalEvals(evalsSnapshot.size);

                // Calculate average score and collect evaluations
                let totalScore = 0;
                let scoreCount = 0;
                const evals: EvalItem[] = [];
                evalsSnapshot.forEach((doc) => {
                    const data = doc.data();
                    evals.push({
                        id: doc.id,
                        mode: data.mode,
                        createdAt: data.createdAt,
                        result: data.result
                    });
                    if (data.mode === 'B' && data.result?.total_score != null) {
                        totalScore += data.result.total_score;
                        scoreCount++;
                    }
                });
                // Sort by createdAt descending and take first 5
                evals.sort((a, b) => {
                    const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt) || new Date(0);
                    const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt) || new Date(0);
                    return dateB.getTime() - dateA.getTime();
                });
                setRecentEvals(evals.slice(0, 5));
                if (scoreCount > 0) {
                    setAvgScore(Math.round(totalScore / scoreCount));
                }
            } catch (err) {
                console.error('Error fetching evaluations:', err);
            }

            // 3. Get Fingerprint
            const fp = await FingerprintJS.load();
            const result = await fp.get();
            setFingerprint(result.visitorId);

            setDataLoading(false);
        };
        init();
    }, [user, authLoading]);

    const handleClaim = async () => {
        if (!user) return;
        setDataLoading(true);
        const result = await claimCredits(fingerprint, user.uid);
        if ('error' in result) {
            setClaimMsg(`Error: ${result.error}`);
        } else {
            setClaimMsg(result.message as string);
            // refresh credits from Firebase
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                setCredits(userDoc.data()?.credits || 0);
            }
        }
        setDataLoading(false);
    };

    if (authLoading || dataLoading) return (
        <div className="flex items-center justify-center h-[calc(100vh-100px)]">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">Welcome back, {userName}!</h1>
                    <p className="text-zinc-400">Here is what is happening with your evaluations today.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/dashboard/docs" className="px-4 py-2 text-sm font-medium text-zinc-300 bg-zinc-900 border border-zinc-800 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors">
                        Documentation
                    </Link>
                    <Link href="/dashboard/upload" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors shadow-lg shadow-blue-900/20">
                        + New Eval
                    </Link>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Credits Card */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden group">
                    {/* Glow */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-blue-500/20 transition-colors"></div>

                    <div className="relative z-10">
                        <h3 className="text-zinc-400 font-medium text-sm mb-1">Available Credits</h3>
                        <div className="flex items-baseline gap-2 mb-4">
                            <span className="text-4xl font-bold text-white">{credits}</span>
                            <span className="text-sm text-zinc-500">credits left</span>
                        </div>
                        {credits === 0 ? (
                            <div className="space-y-3">
                                <p className="text-xs text-amber-500 bg-amber-500/10 px-2 py-1 rounded inline-block">Running low on credits</p>
                                <button onClick={handleClaim} disabled={dataLoading} className="w-full py-2 text-sm font-medium bg-white text-black rounded-lg hover:bg-zinc-200 transition-colors">
                                    Claim Free Credits
                                </button>
                                {claimMsg && <p className="text-xs text-zinc-400">{claimMsg}</p>}
                            </div>
                        ) : (
                            <Link href="/dashboard/credits" className="w-full py-2 text-sm font-medium bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:opacity-90 transition-all block text-center shadow-lg shadow-blue-500/20">
                                Buy More Credits
                            </Link>
                        )}
                    </div>
                </div>

                {/* Total Evaluations */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between">
                    <div>
                        <h3 className="text-zinc-400 font-medium text-sm mb-1">Total Evaluations</h3>
                        <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-white">{totalEvals}</span>
                            <span className="text-sm text-zinc-500">all time</span>
                        </div>
                    </div>
                    <Link href="/dashboard/history" className="h-10 flex items-center justify-center bg-zinc-800 text-sm text-zinc-300 rounded-lg mt-4 hover:bg-zinc-700 transition-colors">
                        View History
                    </Link>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Upload Card */}
                <Link href="/dashboard/upload" className="p-8 rounded-2xl bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 flex flex-col items-center text-center justify-center space-y-4 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-900/10 transition-all cursor-pointer group">
                    <div className="w-16 h-16 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white">Upload Answer Sheet</h3>
                        <p className="text-zinc-400 text-sm mt-1 max-w-xs mx-auto">Upload question paper and answer sheets to start automated grading.</p>
                    </div>
                </Link>

                {/* Upload Question Paper Card */}
                <Link href="/dashboard/exam" className="p-8 rounded-2xl bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 flex flex-col items-center text-center justify-center space-y-4 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-900/10 transition-all cursor-pointer group">
                    <div className="w-16 h-16 rounded-full bg-emerald-600/10 flex items-center justify-center text-emerald-500 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white">Upload Question Paper</h3>
                        <p className="text-zinc-400 text-sm mt-1 max-w-xs mx-auto">Create an exam with your question paper and share code with students.</p>
                    </div>
                </Link>
            </div>

            {/* Recent Evaluations */}
            <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white">Recent Evaluations</h2>
                    <Link href="/dashboard/history" className="text-sm text-blue-500 hover:text-blue-400 font-medium">View All</Link>
                </div>

                {recentEvals.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-zinc-800 rounded-xl">
                        <p className="text-zinc-500">No recent evaluations found.</p>
                        <Link href="/dashboard/upload" className="mt-2 text-white font-medium hover:text-blue-500 transition-colors inline-block">Start your first evaluation</Link>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recentEvals.map((eval_) => {
                            const modeLabels: Record<string, { label: string; color: string }> = {
                                'A': { label: 'Answer Generator', color: 'bg-blue-600' },
                                'B': { label: 'Sheet Grading', color: 'bg-purple-600' },
                                'C': { label: 'Report Generator', color: 'bg-green-600' }
                            };
                            const mode = modeLabels[eval_.mode] || { label: 'Evaluation', color: 'bg-zinc-600' };
                            const date = eval_.createdAt?.toDate?.() || new Date(eval_.createdAt) || new Date();
                            const score = eval_.result?.total_score || eval_.result?.overall_score;

                            return (
                                <Link key={eval_.id} href={`/dashboard/history?id=${eval_.id}`} className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-xl hover:bg-zinc-800 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <span className={`px-2 py-1 text-xs font-bold text-white rounded ${mode.color}`}>{eval_.mode}</span>
                                        <div>
                                            <p className="text-white font-medium text-sm">{mode.label}</p>
                                            <p className="text-zinc-500 text-xs">{date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                    </div>
                                    {score != null && (
                                        <span className={`text-lg font-bold ${score >= 70 ? 'text-green-500' : score >= 40 ? 'text-amber-500' : 'text-red-500'}`}>
                                            {score}/100
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
