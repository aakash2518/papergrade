'use client';

import Link from "next/link";
import { useState } from "react";
import { LoginModal } from "./components/LoginModal";

export default function Home() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  return (
    <main className="min-h-screen bg-black text-zinc-100 selection:bg-blue-500/30">
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />

      {/* Hero Section */}
      <section className="relative pt-32 pb-40 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-black">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-blue-500 opacity-20 blur-[100px]"></div>
        </div>

        <div className="relative px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
          <div className="flex-1 text-center lg:text-left space-y-10">
            <div className="space-y-6">
              <div className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-sm text-blue-400 backdrop-blur-sm">
                <span className="flex h-2 w-2 rounded-full bg-blue-500 mr-2"></span>
                Now Live: Reports Generation
              </div>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.1]">
                Evaluate Answer Sheets <br className="hidden lg:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600">in Seconds.</span>
              </h1>
              <p className="text-xl text-zinc-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                AI-powered grading for modern educators. Upload answer sheets, Question Papers, get instant scores, and actionable feedback.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start">
              <button
                onClick={() => setIsLoginOpen(true)}
                className="inline-flex h-14 items-center justify-center rounded-2xl bg-white text-black px-8 text-lg font-bold transition-all hover:bg-zinc-200 hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
              >
                Start For Free
              </button>
              <Link
                href="#how-it-works"
                className="inline-flex h-14 items-center justify-center rounded-2xl bg-zinc-900 border border-zinc-800 px-8 text-lg font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:text-white"
              >
                How it Works
              </Link>
            </div>

            <div className="pt-8 flex items-center justify-center lg:justify-start gap-8 text-zinc-500">
              <div className="flex -space-x-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-black bg-zinc-800"></div>
                ))}
              </div>
              <div className="text-sm">
                <div className="flex text-yellow-500 mb-1">★★★★★</div>
                <p>Rate us on trustpilot</p>
              </div>
            </div>
          </div>

          {/* Hero Mockup with Glow */}
          <div className="flex-1 w-full max-w-xl lg:max-w-none relative perspective-1000">
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-500 to-purple-600 blur-3xl opacity-20 rounded-[30px]"></div>
            <div className="aspect-[4/3] bg-zinc-950 rounded-2xl border border-zinc-800 relative overflow-hidden flex items-center justify-center shadow-2xl transform rotate-y-12 rotate-x-6 hover:rotate-0 transition-all duration-700 ease-out">
              <div className="absolute inset-0 bg-grid-white/5 bg-[size:30px_30px]"></div>
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>

              <div className="relative z-10 w-full h-full p-8 flex flex-col">
                {/* Mock UI Header */}
                <div className="flex items-center justify-between mb-8">
                  <div className="flex gap-4">
                    <div className="w-32 h-8 bg-zinc-800/50 rounded-lg animate-pulse"></div>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-8 h-8 rounded-full bg-zinc-800/50"></div>
                  </div>
                </div>

                {/* Mock Stats */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-24 bg-zinc-900/50 border border-zinc-800/50 rounded-xl p-4">
                      <div className="w-8 h-8 rounded bg-blue-500/10 mb-2"></div>
                      <div className="w-16 h-4 bg-zinc-800 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>

                {/* Mock Graph */}
                <div className="flex-1 bg-zinc-900/30 border border-zinc-800/30 rounded-xl relative overflow-hidden">
                  <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-blue-500/10 to-transparent"></div>
                  <svg className="absolute bottom-0 left-0 right-0 h-2/3 w-full text-blue-500/20" viewBox="0 0 100 50" preserveAspectRatio="none">
                    <path d="M0 50 L10 45 L20 48 L30 30 L40 35 L50 20 L60 25 L70 10 L80 15 L90 5 L100 0 V50 H0" fill="currentColor" />
                    <path d="M0 50 L10 45 L20 48 L30 30 L40 35 L50 20 L60 25 L70 10 L80 15 L90 5 L100 0" stroke="rgb(59 130 246)" strokeWidth="0.5" fill="none" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-32 bg-zinc-950 relative">
        <div className="absolute inset-0 bg-dot-white/10 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center mb-24 space-y-4">
            <h2 className="text-4xl font-bold text-white">How PaperGrade Works</h2>
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">Automated grading in 3 simple steps. Just focusing on what matters - teaching.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 relative">
            <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-blue-900 to-transparent -z-10"></div>

            {/* Step 1: Upload */}
            <div className="group relative bg-zinc-900/50 backdrop-blur-sm p-8 rounded-3xl border border-zinc-800 flex flex-col items-center text-center transition-all hover:bg-zinc-900 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/10 h-96">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-black border border-zinc-800 rounded-2xl flex items-center justify-center text-2xl font-bold text-blue-500 shadow-xl group-hover:scale-110 transition-transform duration-300">1</div>
                <div className="absolute -inset-4 bg-blue-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">Upload Papers</h3>
              <p className="text-zinc-400 leading-relaxed mb-8">
                Drag & drop your question paper and answer sheets. We support PDF and images.
              </p>
              <div className="mt-auto w-full p-4 bg-black/50 rounded-xl border border-zinc-800 text-xs text-zinc-500 flex justify-between items-center group-hover:border-blue-500/30 transition-colors">
                <span>File Types</span>
                <span className="text-blue-400 font-mono">PDF, JPG, PNG</span>
              </div>
            </div>

            {/* Step 2: AI Analysis */}
            <div className="group relative bg-zinc-900/50 backdrop-blur-sm p-8 rounded-3xl border border-zinc-800 flex flex-col items-center text-center transition-all hover:bg-zinc-900 hover:border-purple-500/30 hover:shadow-2xl hover:shadow-purple-500/10 h-96">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-black border border-zinc-800 rounded-2xl flex items-center justify-center text-2xl font-bold text-purple-500 shadow-xl group-hover:scale-110 transition-transform duration-300">2</div>
                <div className="absolute -inset-4 bg-purple-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">AI Analysis</h3>
              <p className="text-zinc-400 leading-relaxed mb-8">
                Our Vision LLM evaluates subjective and objective answers with human-level accuracy.
              </p>
              <div className="mt-auto w-full h-12 bg-black/50 rounded-xl border border-zinc-800 overflow-hidden relative">
                <div className="absolute inset-0 bg-purple-500/10 animate-pulse"></div>
                <div className="absolute top-0 left-0 h-full w-1/3 bg-purple-500/20 blur-md animate-scan"></div>
                <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-purple-400">
                  PROCESSING...
                </div>
              </div>
            </div>

            {/* Step 3: Get Results */}
            <div className="group relative bg-zinc-900/50 backdrop-blur-sm p-8 rounded-3xl border border-zinc-800 flex flex-col items-center text-center transition-all hover:bg-zinc-900 hover:border-green-500/30 hover:shadow-2xl hover:shadow-green-500/10 h-96">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-black border border-zinc-800 rounded-2xl flex items-center justify-center text-2xl font-bold text-green-500 shadow-xl group-hover:scale-110 transition-transform duration-300">3</div>
                <div className="absolute -inset-4 bg-green-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">Get Results</h3>
              <p className="text-zinc-400 leading-relaxed mb-8">
                Download detailed PDF reports with annotated sheets and performance analytics.
              </p>
              <button className="mt-auto w-full py-3 bg-green-600/10 text-green-500 rounded-xl border border-green-600/20 text-sm font-bold hover:bg-green-600 hover:text-white transition-all">
                Download Report
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-32 bg-black border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <h2 className="text-4xl font-bold text-white mb-4">Everything you need</h2>
            <p className="text-zinc-400">Built for individual teachers and large institutes.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "AI Grading", desc: "Human-like evaluation for objective & subjective answers.", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
              { title: "Detailed Reports", desc: "Strengths, weaknesses, and improvement areas.", icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
              { title: "Plagiarism Check", desc: "Detect copying between students instantly.(Enterprise Tier Only)", icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" },
              { title: "Analytics", desc: "Class-wide performance trends and insights.", icon: "M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" }
            ].map((feature, i) => (
              <div key={i} className="p-8 rounded-3xl bg-zinc-900/30 border border-zinc-800 hover:bg-zinc-900 hover:border-blue-500/30 transition-all group duration-300">
                <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center mb-6 text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-colors shadow-lg">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={feature.icon} />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-zinc-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-32 bg-zinc-950 border-t border-zinc-900 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]"></div>
          <div className="absolute right-1/4 top-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center mb-20 space-y-4">
            <div className="inline-flex items-center rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1 text-sm text-purple-400 backdrop-blur-sm mb-4">
              <span className="flex h-2 w-2 rounded-full bg-purple-500 mr-2"></span>
              Simple Pricing
            </div>
            <h2 className="text-4xl lg:text-5xl font-bold text-white">Choose Your Plan</h2>
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              Start for free and scale as you grow. No hidden fees, no surprises.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-6">
            {/* Basic Plan */}
            <div className="group relative bg-zinc-900/50 backdrop-blur-sm p-8 rounded-3xl border border-zinc-800 flex flex-col transition-all duration-500 hover:bg-zinc-900 hover:border-zinc-600 hover:-translate-y-2 hover:shadow-xl hover:shadow-zinc-900/50">
              <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-shimmer pointer-events-none"></div>
              <div className="mb-8 relative">
                <h3 className="text-xl font-bold text-white mb-2">Basic</h3>
                <p className="text-zinc-400 text-sm">Perfect for trying out PaperGrade</p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-bold text-white">Free</span>
                </div>
                <p className="text-zinc-500 text-sm mt-2">30 credits on signup</p>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "30 free evaluation credits",
                  "AI-powered grading",
                  "PDF report generation",
                  "Basic analytics",
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-zinc-300">
                    <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => setIsLoginOpen(true)}
                className="w-full py-4 rounded-2xl bg-zinc-800 text-white font-bold transition-all duration-300 hover:bg-zinc-700 border border-zinc-700 hover:scale-[1.02]"
              >
                Get Started Free
              </button>
            </div>

            {/* Pro Plan - Featured */}
            <div className="group relative bg-gradient-to-b from-blue-900/40 to-purple-900/40 backdrop-blur-sm p-8 rounded-3xl border-2 border-blue-500/60 flex flex-col transition-all duration-500 shadow-2xl shadow-blue-500/20 scale-105 hover:scale-110 hover:shadow-blue-500/40 animate-float">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                <span className="bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 animate-gradient text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wide shadow-lg">
                  ✨ Save 20%
                </span>
              </div>
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-blue-500/5 to-purple-500/5 animate-pulse pointer-events-none"></div>

              <div className="mb-8 relative">
                <h3 className="text-xl font-bold text-white mb-2">Pro</h3>
                <p className="text-zinc-400 text-sm">Best value for teachers</p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">₹80</span>
                  <span className="text-zinc-500 line-through">₹100</span>
                </div>
                <p className="text-zinc-400 text-sm mt-2">100 evaluation credits</p>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "100 evaluation credits",
                  "AI-powered grading",
                  "PDF report generation",
                  "Performance analytics",
                  "Support reply within 4-6 hours",
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-zinc-200">
                    <svg className="w-5 h-5 text-blue-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href="/dashboard/credits"
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 animate-gradient text-white font-bold transition-all duration-300 hover:scale-[1.03] text-center shadow-lg shadow-blue-500/30"
              >
                Buy Now
              </Link>
            </div>

            {/* Enterprise Edition */}
            <div className="group relative bg-gradient-to-b from-emerald-900/30 to-green-900/20 backdrop-blur-sm p-8 rounded-3xl border border-emerald-500/40 flex flex-col transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-emerald-500/20 hover:border-emerald-400/60 animate-pulse-glow">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                <span className="bg-gradient-to-r from-emerald-500 to-green-400 text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wide shadow-lg">
                  🚀 Save 20%
                </span>
              </div>
              <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-shimmer pointer-events-none"></div>

              <div className="mb-8 relative">
                <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-300 mb-2">Enterprise Edition</h3>
                <p className="text-zinc-400 text-sm">For power users & institutions</p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-300">₹800</span>
                  <span className="text-zinc-500 line-through">₹1000</span>
                </div>
                <p className="text-zinc-400 text-sm mt-2">1000 evaluation credits</p>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "1000 evaluation credits",
                  "Bulk sheet evaluation",
                  "Priority support",
                  "Advanced PDF reports",
                  "Performance analytics",
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-zinc-200">
                    <svg className="w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href="/dashboard/credits"
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-bold transition-all duration-300 hover:scale-[1.03] text-center shadow-lg shadow-emerald-500/30"
              >
                Buy Now
              </Link>
            </div>
          </div>

          {/* Bottom Note */}
          <div className="text-center mt-12">
            <p className="text-zinc-500 text-sm">
              Secured by razorpay
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-32 bg-black border-t border-zinc-900">
        <div className="max-w-3xl mx-auto px-4 space-y-12">
          <h2 className="text-3xl font-bold text-white text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {[
              { q: "How accurate is the grading?", a: "Our system achieves most accuracy for clear handwriting, comparable to human grading but much faster." },
              { q: "Does it support handwritten answers?", a: "Yes, PaperGrade is specifically designed to recognize and evaluate handwritten answer sheets, as well as printed ones." },
              { q: "Is my data secure?", a: "Absolutely. All data is encrypted in transit and at rest." },
            ].map((item, i) => (
              <div key={i} className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-6 transition-all hover:bg-zinc-900">
                <h3 className="text-lg font-bold text-white mb-2">{item.q}</h3>
                <p className="text-zinc-400 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>



    </main>
  );
}
