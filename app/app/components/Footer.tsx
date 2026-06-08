'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Footer() {
    const pathname = usePathname();

    // Hide footer on dashboard routes
    if (pathname?.startsWith('/dashboard')) return null;

    return (
        <footer className="border-t border-zinc-800 bg-black py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="space-y-4">
                        <Link href="/" className="flex items-center gap-2 text-xl font-bold text-white">
                            <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
                            PaperGrade
                        </Link>
                        <p className="text-sm text-zinc-400">
                            Automated AI grading system for schools, coachings, and students. Save time with instant evaluations.
                        </p>
                    </div>

                    {/* Resources */}
                    <div>
                        <h3 className="font-semibold text-white mb-4">Resources</h3>
                        <ul className="space-y-2 text-sm text-zinc-400">
                            <li><Link href="/dashboard/docs" className="hover:text-blue-500 transition-colors">Documentation</Link></li>
                            <li><Link href="/features" className="hover:text-blue-500 transition-colors">Features</Link></li>
                        </ul>
                    </div>

                    {/* Company */}
                    <div>
                        <h3 className="font-semibold text-white mb-4">Company</h3>
                        <ul className="space-y-2 text-sm text-zinc-400">
                            <li><Link href="/" className="hover:text-blue-500 transition-colors">Homepage</Link></li>
                            <li><Link href="/contact" className="hover:text-blue-500 transition-colors">Contact</Link></li>
                        </ul>
                    </div>

                    {/* Legal */}
                    <div>
                        <h3 className="font-semibold text-white mb-4">Legal</h3>
                        <ul className="space-y-2 text-sm text-zinc-400">
                            <li><Link href="/privacy" className="hover:text-blue-500 transition-colors">Privacy Policy</Link></li>
                            <li><Link href="/terms" className="hover:text-blue-500 transition-colors">Terms of Service</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-zinc-800 text-center text-sm text-zinc-500">
                    <p>&copy; {new Date().getFullYear()} PaperGrade. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
