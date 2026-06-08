'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';

export default function PapergradePage() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [checkingOnboarding, setCheckingOnboarding] = useState(true);
    const [hasOnboarding, setHasOnboarding] = useState(false);

    // Get user's first name
    const userName = user?.displayName?.split(' ')[0] || 'there';

    useEffect(() => {
        const checkOnboarding = async () => {
            if (!user) {
                setCheckingOnboarding(false);
                return;
            }

            try {
                const onboardingDoc = await getDoc(doc(db, 'users', user.uid, 'profile', 'onboarding'));
                setHasOnboarding(onboardingDoc.exists());
            } catch (error) {
                console.error('Failed to check onboarding:', error);
            } finally {
                setCheckingOnboarding(false);
            }
        };

        if (!loading) {
            checkOnboarding();
        }
    }, [user, loading]);

    // Show loading while checking
    if (loading || checkingOnboarding) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black flex items-center justify-center">
                <div className="text-center space-y-4">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-zinc-400">Loading Papergrade...</p>
                </div>
            </div>
        );
    }

    // Show onboarding prompt if not completed
    if (!hasOnboarding) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black flex items-center justify-center p-6">
                <div className="max-w-lg w-full">
                    {/* Card */}
                    <div className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-8 space-y-6 shadow-2xl">
                        {/* User Profile */}
                        <div className="text-center space-y-4">
                            {user?.photoURL ? (
                                <img
                                    src={user.photoURL}
                                    alt="Profile"
                                    className="w-24 h-24 rounded-full mx-auto border-4 border-blue-500/50 shadow-lg shadow-blue-500/20"
                                />
                            ) : (
                                <div className="w-24 h-24 rounded-full mx-auto bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-4xl font-bold text-white shadow-lg">
                                    {userName.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div>
                                <h1 className="text-2xl font-bold text-white">Hey {userName}! 👋</h1>
                                <p className="text-zinc-400 mt-1">Welcome to Papergrade</p>
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="h-px bg-gradient-to-r from-transparent via-zinc-700 to-transparent"></div>

                        {/* Setup Required */}
                        <div className="text-center space-y-4">
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-full">
                                <span className="text-lg">⚡</span>
                                <span className="text-amber-400 text-sm font-medium">One-Time Setup Required</span>
                            </div>

                            <h2 className="text-xl font-semibold text-white">
                                Complete Your Profile Setup
                            </h2>

                            <p className="text-zinc-400 text-sm leading-relaxed">
                                Before you can use Papergrade, we need to personalize your experience.
                                This quick assessment helps us tailor AI evaluation to your specific exam needs.
                            </p>

                            {/* What you'll tell us */}
                            <div className="bg-zinc-800/50 rounded-xl p-4 space-y-2 text-left">
                                <p className="text-xs text-zinc-500 uppercase font-medium">What we'll ask:</p>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm text-zinc-300">
                                        <span className="text-blue-400">✓</span> Your education level
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-zinc-300">
                                        <span className="text-blue-400">✓</span> Exams you're preparing for
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-zinc-300">
                                        <span className="text-blue-400">✓</span> Your evaluation preferences
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-zinc-300">
                                        <span className="text-blue-400">✓</span> Your goals & timeline
                                    </div>
                                </div>
                            </div>

                            <p className="text-xs text-zinc-500">
                                ⏱️ Takes less than 2 minutes
                            </p>
                        </div>

                        {/* CTA Button */}
                        <Link
                            href="/onboarding?redirect=papergrade"
                            className="block w-full py-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold text-center hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40"
                        >
                            Complete Setup →
                        </Link>

                        {/* Skip for now */}
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="block w-full text-center text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
                        >
                            Skip for now
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Show Papergrade content if onboarding is complete
    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white p-6">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-4">
                    <div className="text-6xl">📝</div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                        Papergrade
                    </h1>
                    <p className="text-zinc-400 text-lg">AI-powered answer sheet evaluation</p>
                </div>

                {/* Coming Soon Card */}
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 text-center space-y-4">
                    <div className="text-5xl"></div>
                    <h2 className="text-2xl font-bold">Paid Tier only   </h2>
                    <p className="text-zinc-400 max-w-md mx-auto">
                        This section is only available to Enterprise Tier. Please buy Enterprise edition at least one time to access this.
                    </p>

                    {/* Features Preview */}
                    <div className="grid md:grid-cols-3 gap-4 mt-8">
                        <div className="p-4 bg-zinc-800/50 rounded-xl">
                            <div className="text-3xl mb-2"></div>
                            <h3 className="font-medium">Upload Sheets</h3>
                            <p className="text-sm text-zinc-500">Scan or upload answer sheets</p>
                        </div>
                        <div className="p-4 bg-zinc-800/50 rounded-xl">
                            <div className="text-3xl mb-2"></div>
                            <h3 className="font-medium">More tools</h3>
                            <p className="text-sm text-zinc-500">Get instant AI-powered grading with more detailed reports</p>
                        </div>
                        <div className="p-4 bg-zinc-800/50 rounded-xl">
                            <div className="text-3xl mb-2"></div>
                            <h3 className="font-medium">Detailed Reports</h3>
                            <p className="text-sm text-zinc-500">Comprehensive feedback & analytics</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
