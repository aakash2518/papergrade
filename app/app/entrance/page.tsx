'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function EntrancePage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/entrance/dashboard');
    }, [router]);

    return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="text-center space-y-4">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-zinc-400">Redirecting to Entrance Exam Dashboard...</p>
            </div>
        </div>
    );
}
