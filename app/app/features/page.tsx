export default function FeaturesPage() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 pb-12 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                <div className="text-center space-y-4">
                    <h1 className="text-4xl lg:text-5xl font-bold">PaperGrade Features</h1>
                    <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
                        Discover the powerful tools that make PaperGrade the ultimate AI grading assistant.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Feature 1: PDF Reports */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-blue-500/50 transition-colors">
                        <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 text-blue-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-4">Export to PDF & Excel</h2>
                        <p className="text-zinc-400 leading-relaxed">
                            Generate comprehensive reports for every student. Download annotated answer sheets with marks and detailed feedback. Export class-wide performance data to Excel for easy record keeping.
                        </p>
                    </div>

                    {/* Feature 2: Smart Grading */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-purple-500/50 transition-colors">
                        <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-6 text-purple-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-4">Precision Grading</h2>
                        <p className="text-zinc-400 leading-relaxed">
                            Our AI evaluates both objective and subjective answers with most accuracy. It understands context, checks for key points, and assigns marks based on your customizable marking scheme.
                        </p>
                    </div>

                    {/* Feature 3: Difficulty Analysis */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-green-500/50 transition-colors">
                        <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center mb-6 text-green-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-4">Difficulty Level Analytics</h2>
                        <p className="text-zinc-400 leading-relaxed">
                            Automatically categorize questions by difficulty level (Easy, Medium, Hard). Understand student performance across different complexity levels to tailor future lessons.
                        </p>
                    </div>

                    {/* Feature 4: Plagiarism Detection */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-red-500/50 transition-colors">
                        <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center mb-6 text-red-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-4">Insightful Feedback</h2>
                        <p className="text-zinc-400 leading-relaxed">
                            It doesn't just grade; it teaches. The AI provides detailed comments on where students lost marks and how they can improve, saving you from writing the same feedback repeatedly.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
