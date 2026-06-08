'use client';

import { useState, useEffect } from 'react';

interface User {
    uid: string;
    email: string | null;
    credits: number;
    createdAt?: any;
}

export default function AdminCreditsPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);

    // Security: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return (
            <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
                <h1 className="text-4xl font-bold text-zinc-800 mb-4">404</h1>
                <p className="text-zinc-500">Page not found</p>
            </div>
        );
    }

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/credits');
            const data = await res.json();
            if (data.users) {
                setUsers(data.users);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateCredits = async (uid: string, action: string, amount?: number) => {
        setUpdating(uid);
        try {
            const res = await fetch('/api/admin/credits', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid, action, amount })
            });
            const data = await res.json();
            if (data.success) {
                setUsers(users.map(u =>
                    u.uid === uid ? { ...u, credits: data.credits } : u
                ));
            } else {
                alert(data.error || 'Failed to update');
            }
        } catch (error) {
            console.error('Error updating credits:', error);
            alert('Failed to update credits');
        } finally {
            setUpdating(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
                <div className="text-white">Loading users...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-2">Admin: Manage Credits</h1>
                <p className="text-zinc-500 mb-8">View and manage user credits (Local Only)</p>

                <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-zinc-800">
                                <th className="text-left p-4 text-zinc-400 font-medium">Email</th>
                                <th className="text-center p-4 text-zinc-400 font-medium">Credits</th>
                                <th className="text-right p-4 text-zinc-400 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="p-8 text-center text-zinc-500">
                                        No users found
                                    </td>
                                </tr>
                            ) : (
                                users.map((user) => (
                                    <tr key={user.uid} className="border-b border-zinc-800/50 hover:bg-zinc-800/30">
                                        <td className="p-4">
                                            <div className="text-white">{user.email}</div>
                                            <div className="text-xs text-zinc-600">{user.uid}</div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className={`text-2xl font-bold ${user.credits > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {user.credits}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => updateCredits(user.uid, 'add', 1)}
                                                    disabled={updating === user.uid}
                                                    className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white text-sm disabled:opacity-50"
                                                >
                                                    +1
                                                </button>
                                                <button
                                                    onClick={() => updateCredits(user.uid, 'add', 5)}
                                                    disabled={updating === user.uid}
                                                    className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white text-sm disabled:opacity-50"
                                                >
                                                    +5
                                                </button>
                                                <button
                                                    onClick={() => updateCredits(user.uid, 'add', 10)}
                                                    disabled={updating === user.uid}
                                                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm disabled:opacity-50"
                                                >
                                                    +10
                                                </button>
                                                <button
                                                    onClick={() => updateCredits(user.uid, 'reset')}
                                                    disabled={updating === user.uid}
                                                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm disabled:opacity-50"
                                                >
                                                    Reset
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 text-center">
                    <button
                        onClick={fetchUsers}
                        className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-sm"
                    >
                        Refresh
                    </button>
                </div>

                <p className="text-xs text-zinc-600 text-center mt-8">
                    ⚠️ This page should only be accessed locally for admin purposes
                </p>
            </div>
        </div>
    );
}
