export default function AboutPage() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 pb-12 px-4">
            <div className="max-w-3xl mx-auto space-y-8">
                <h1 className="text-4xl font-bold">About PaperGrade</h1>

                <p className="text-lg text-zinc-300 leading-relaxed">
                    PaperGrade is an AI-powered automated grading system designed to help educators, coaching institutes, and students save valuable time. By leveraging advanced machine learning models, we provide instant, consistent, and detailed evaluations for handwritten answer sheets.
                </p>

                <div className="grid md:grid-cols-3 gap-6 mt-12">
                    <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <h3 className="text-xl font-bold mb-2 text-blue-400">Fast</h3>
                        <p className="text-zinc-400">Get results in seconds, not days.</p>
                    </div>
                    <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <h3 className="text-xl font-bold mb-2 text-purple-400">Accurate</h3>
                        <p className="text-zinc-400">Consistent grading with detailed feedback.</p>
                    </div>
                    <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <h3 className="text-xl font-bold mb-2 text-green-400">Scalable</h3>
                        <p className="text-zinc-400">Handle thousands of sheets effortlessly.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
