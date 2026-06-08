'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

const SAMPLE_POSTS = [
    { id: 1, author: 'Rahul S.', avatar: '👨‍🎓', title: 'JEE Main 2026 - Study Group', content: 'Looking for serious aspirants to form a study group for JEE Main 2026.', tags: ['JEE Main', 'Engineering'], likes: 45, comments: 12, time: '2 hours ago' },
    { id: 2, author: 'Priya M.', avatar: '👩‍🔬', title: 'NEET Biology Notes - Free Download', content: 'I\'ve compiled all my biology notes for NEET preparation.', tags: ['NEET', 'Biology'], likes: 128, comments: 34, time: '5 hours ago' },
    { id: 3, author: 'Amit K.', avatar: '👨‍💻', title: 'How I cracked CAT with 99.5 percentile', content: 'Sharing my complete preparation strategy and resources.', tags: ['CAT', 'MBA', 'Success Story'], likes: 256, comments: 67, time: '1 day ago' },
];

const CATEGORIES = [
    { name: 'All Posts', icon: '📚', count: 1234 },
    { name: 'Study Groups', icon: '👥', count: 89 },
    { name: 'Resources', icon: '📁', count: 456 },
    { name: 'Doubt Clearing', icon: '❓', count: 234 },
    { name: 'Success Stories', icon: '🏆', count: 78 },
];

export default function CommunityPage() {
    const { user } = useAuth();
    const [selectedCategory, setSelectedCategory] = useState('All Posts');

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white">
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse"></div>
            </div>

            <header className="relative z-10 p-6 border-b border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="text-zinc-400 hover:text-white">←</Link>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">Student Community</h1>
                            <p className="text-sm text-zinc-500">Connect, Learn, Grow Together</p>
                        </div>
                    </div>
                    {user ? (
                        <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors">+ Create Post</button>
                    ) : (
                        <Link href="/" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors">Sign In to Post</Link>
                    )}
                </div>
            </header>

            <main className="relative z-10 max-w-6xl mx-auto p-6">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                            <h2 className="font-semibold mb-4 text-zinc-300">Categories</h2>
                            <div className="space-y-2">
                                {CATEGORIES.map((cat) => (
                                    <button key={cat.name} onClick={() => setSelectedCategory(cat.name)}
                                        className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${selectedCategory === cat.name ? 'bg-indigo-600/20 border border-indigo-500/50 text-indigo-400' : 'hover:bg-zinc-800 text-zinc-400'}`}>
                                        <div className="flex items-center gap-2">
                                            <span>{cat.icon}</span>
                                            <span className="text-sm">{cat.name}</span>
                                        </div>
                                        <span className="text-xs bg-zinc-800 px-2 py-0.5 rounded">{cat.count}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                            <h2 className="font-semibold mb-4 text-zinc-300">Community Stats</h2>
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between"><span className="text-zinc-500">Members</span><span className="font-bold text-indigo-400">12,456</span></div>
                                <div className="flex justify-between"><span className="text-zinc-500">Posts Today</span><span className="font-bold text-green-400">89</span></div>
                                <div className="flex justify-between"><span className="text-zinc-500">Active Now</span><span className="font-bold text-amber-400">234</span></div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-3 space-y-4">
                        <div className="bg-gradient-to-r from-indigo-600/20 to-violet-600/20 border border-indigo-500/30 rounded-2xl p-6 text-center">
                            <span className="text-4xl block mb-3">🚀</span>
                            <h2 className="text-xl font-bold mb-2">Community Coming Soon!</h2>
                            <p className="text-zinc-400 text-sm">We're building an amazing community platform for students. Stay tuned!</p>
                        </div>

                        {SAMPLE_POSTS.map((post) => (
                            <div key={post.id} className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-all">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-xl">{post.avatar}</div>
                                    <div>
                                        <p className="font-medium">{post.author}</p>
                                        <p className="text-xs text-zinc-500">{post.time}</p>
                                    </div>
                                </div>
                                <h3 className="text-lg font-semibold mb-2">{post.title}</h3>
                                <p className="text-zinc-400 text-sm mb-4">{post.content}</p>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {post.tags.map((tag) => (
                                        <span key={tag} className="px-2 py-1 bg-zinc-800 text-zinc-400 text-xs rounded-full">#{tag}</span>
                                    ))}
                                </div>
                                <div className="flex items-center gap-6 pt-4 border-t border-zinc-800 text-sm text-zinc-500">
                                    <span>❤️ {post.likes}</span>
                                    <span>💬 {post.comments}</span>
                                    <span>📤 Share</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
