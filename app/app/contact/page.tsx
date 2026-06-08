export default function ContactPage() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 pb-12 px-4">
            <div className="max-w-2xl mx-auto space-y-8">
                <div className="text-center space-y-4">
                    <h1 className="text-4xl font-bold">Contact Us</h1>
                    <p className="text-zinc-400 text-lg">We'd love to hear from you. Check out our support channels below.</p>
                </div>

                <div className="grid gap-6">
                    <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
                        <h2 className="text-xl font-bold mb-2">Email Support</h2>
                        <p className="text-zinc-400 mb-4">For general inquiries and support questions.</p>
                        <a href="mailto:devtoolastro@gmail.com" className="text-blue-500 hover:text-blue-400 font-medium text-lg">
                            devtoolastro@gmail.com
                        </a>
                    </div>

                    <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
                        <h2 className="text-xl font-bold mb-2">Working Hours</h2>
                        <p className="text-zinc-400 mb-4">We're available during the following hours.</p>
                        <div className="space-y-2">
                            <div className="flex items-center gap-3 text-zinc-300">
                                <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="font-medium">Monday - Friday</span>
                            </div>
                            <p className="text-lg font-bold text-white ml-8">9:00 AM - 6:00 PM IST</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
