'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SchoolPage() {
    const router = useRouter();
    useEffect(() => { router.replace('/school/dashboard'); }, [router]);
    return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );
}
