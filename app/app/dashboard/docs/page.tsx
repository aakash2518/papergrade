'use client';

import Link from 'next/link';

export default function DocsPage() {
    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="flex items-center gap-4">
                <Link href="/dashboard" className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold text-white">Documentation</h1>
                    <p className="text-zinc-400">Learn how to use PaperGrade effectively</p>
                </div>
            </div>

            <div className="grid gap-8">
                {/* Section 1: Getting Started */}
                <section className="space-y-4">
                    <h2 className="text-2xl font-bold text-white border-b border-zinc-800 pb-2">Getting Started</h2>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
                        <h3 className="text-xl font-semibold text-blue-400">1. Uploading Files</h3>
                        <p className="text-zinc-300">
                            PaperGrade supports <b>PDF</b> and <b>Image</b> files. Ensure your scans are clear and legible for the best results.
                        </p>
                        <ul className="list-disc list-inside text-zinc-400 space-y-2 ml-2">
                            <li>Max file size: 10MB</li>
                            <li>Supported formats: .pdf, .jpg, .png, .jpeg</li>
                            <li>Ensure good lighting if taking photos of handwritten sheets</li>
                        </ul>
                    </div>
                </section>

                {/* Section 2: Evaluation Modes */}
                <section className="space-y-4">
                    <h2 className="text-2xl font-bold text-white border-b border-zinc-800 pb-2">Evaluation Modes</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                            <span className="px-2 py-1 bg-blue-600/20 text-blue-400 rounded text-xs font-bold mb-2 inline-block">Service A</span>
                            <h3 className="text-xl font-bold text-white mb-2">Answer Generator</h3>
                            <p className="text-zinc-400 text-sm">
                                Upload a Question Paper to generate detailed answers and marking schemes automatically.
                            </p>
                        </div>
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                            <span className="px-2 py-1 bg-purple-600/20 text-purple-400 rounded text-xs font-bold mb-2 inline-block">Service B</span>
                            <h3 className="text-xl font-bold text-white mb-2">Sheet Grading</h3>
                            <p className="text-zinc-400 text-sm">
                                Upload both a Question Paper and a Student Answer Sheet to get a complete evaluation with scores and feedback.
                            </p>
                        </div>
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                            <span className="px-2 py-1 bg-green-600/20 text-green-400 rounded text-xs font-bold mb-2 inline-block">Service C</span>
                            <h3 className="text-xl font-bold text-white mb-2">Report Generator</h3>
                            <p className="text-zinc-400 text-sm">
                                Upload an Answer Key or Sheet to get a detailed analysis report highlighting strengths and weaknesses.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Section 3: Credits & Billing */}
                <section className="space-y-4">
                    <h2 className="text-2xl font-bold text-white border-b border-zinc-800 pb-2">Credits & Billing</h2>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
                        <p className="text-zinc-300">
                            Each evaluation consumes <b>1 Credit</b>. You receive 3 free credits upon signing up.
                        </p>
                        <div className="flex flex-col gap-2">
                            <p className="text-zinc-400"><span className="text-white font-medium">Free Tier:</span> 3 Credits (One time)</p>
                            <p className="text-zinc-400"><span className="text-white font-medium">Paid Credits:</span> Purchase additional packs from the dashboard.</p>
                        </div>
                        <Link href="/features" className="inline-block text-blue-500 hover:text-blue-400 font-medium">
                            View Features &rarr;
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
