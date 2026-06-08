'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase/config';
import { signOut } from 'firebase/auth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LoginModal } from './LoginModal';

export function Header() {
    const { user, loading } = useAuth();
    const pathname = usePathname();
    const [showLogin, setShowLogin] = useState(false);

    const handleSignOut = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error('Error signing out', error);
        }
    };

    if (pathname?.startsWith('/dashboard')) return null;

    return (
        <>
            <header className="flex justify-between items-center p-4 border-b border-zinc-800 bg-black">
                <div className="flex items-center gap-6">
                    <Link href="/" className="flex items-center gap-2 font-bold text-xl text-white">
                        <img src="/logo.png" alt="PaperGrade Logo" className="h-10 w-auto" />
                        <span>PaperGrade</span>
                    </Link>
                    <nav className="hidden md:flex items-center gap-1">
                        <Link
                            href="/school/dashboard"
                            className="text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 px-3 py-2 rounded-lg transition-colors"
                        >
                            School
                        </Link>
                        <Link
                            href="/entrance/dashboard"
                            className="text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 px-3 py-2 rounded-lg transition-colors"
                        >
                            Entrance Exam
                        </Link>
                        <Link
                            href="/college/dashboard"
                            className="text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 px-3 py-2 rounded-lg transition-colors"
                        >
                            College
                        </Link>
                        <Link
                            href="/community"
                            className="text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 px-3 py-2 rounded-lg transition-colors"
                        >
                            Student Community
                        </Link>
                    </nav>
                </div>

                <div className="flex gap-4 items-center">
                    {!loading && (
                        <>
                            {user ? (
                                <div className="flex items-center gap-4">
                                    <Link
                                        href="/dashboard"
                                        className="text-sm bg-blue-600 text-white hover:bg-blue-500 px-4 py-1.5 rounded-lg font-medium transition-colors shadow-lg shadow-blue-900/20"
                                    >
                                        Dashboard
                                    </Link>
                                    <span className="text-sm text-zinc-300 hidden sm:inline">
                                        {user.displayName || user.email}
                                    </span>
                                    {user.photoURL && (
                                        <img
                                            src={user.photoURL}
                                            alt="Profile"
                                            className="w-8 h-8 rounded-full border border-zinc-700"
                                            referrerPolicy="no-referrer"
                                        />
                                    )}
                                    <button
                                        onClick={handleSignOut}
                                        className="text-sm bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white px-3 py-1.5 rounded transition-colors border border-zinc-800"
                                    >
                                        Sign Out
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setShowLogin(true)}
                                    className="bg-white text-black px-4 py-2 rounded text-sm font-medium hover:bg-zinc-200 transition-colors"
                                >
                                    Sign In
                                </button>
                            )}
                        </>
                    )}
                </div>
            </header>
            <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
        </>
    );
}
