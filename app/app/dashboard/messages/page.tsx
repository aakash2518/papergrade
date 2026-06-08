'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

interface Message {
    id: string;
    title: string;
    content: string;
    type: 'info' | 'warning' | 'success' | 'announcement';
    createdAt: Date;
    isRead: boolean;
}

export default function MessagesPage() {
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const fetchMessages = async () => {
            try {
                // Fetch both global announcements and user-specific messages
                const globalQuery = query(
                    collection(db, 'messages'),
                    where('target', 'in', ['all', user.uid]),
                    orderBy('createdAt', 'desc')
                );

                const snapshot = await getDocs(globalQuery);
                const msgs: Message[] = [];

                snapshot.forEach((docSnap) => {
                    const data = docSnap.data();
                    msgs.push({
                        id: docSnap.id,
                        title: data.title || 'Notification',
                        content: data.content || '',
                        type: data.type || 'info',
                        createdAt: data.createdAt?.toDate() || new Date(),
                        isRead: data.readBy?.includes(user.uid) || false
                    });
                });

                setMessages(msgs);
            } catch (err) {
                // If collection doesn't exist or no messages, just show empty
                setMessages([]);
            } finally {
                setLoading(false);
            }
        };

        fetchMessages();
    }, [user?.uid]);

    const markAsRead = async (messageId: string) => {
        if (!user?.uid) return;
        try {
            const msgRef = doc(db, 'messages', messageId);
            await updateDoc(msgRef, {
                [`readBy.${user.uid}`]: true
            });
            setMessages(msgs => msgs.map(m =>
                m.id === messageId ? { ...m, isRead: true } : m
            ));
        } catch (err) {
            // Silent fail
        }
    };

    const getTypeStyles = (type: string) => {
        switch (type) {
            case 'success':
                return { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: '✓', iconBg: 'bg-green-600' };
            case 'warning':
                return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: '⚠', iconBg: 'bg-amber-600' };
            case 'announcement':
                return { bg: 'bg-blue-500/10', border: 'border-blue-500/30', icon: '📢', iconBg: 'bg-blue-600' };
            default:
                return { bg: 'bg-zinc-800/50', border: 'border-zinc-700', icon: 'ℹ', iconBg: 'bg-zinc-600' };
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white">Messages</h1>
                <p className="text-zinc-400">Updates and notifications from PaperGrade</p>
            </div>

            {/* Messages List */}
            {messages.length === 0 ? (
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-12 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-zinc-800 flex items-center justify-center">
                        <svg className="w-10 h-10 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-white mb-2">No messages yet</h2>
                    <p className="text-zinc-500 max-w-md mx-auto">
                        This is where you'll receive important updates, announcements, and notifications from the PaperGrade team.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {messages.map((message) => {
                        const styles = getTypeStyles(message.type);
                        const isExpanded = expandedId === message.id;

                        return (
                            <div
                                key={message.id}
                                className={`${styles.bg} border ${styles.border} rounded-xl overflow-hidden transition-all ${!message.isRead ? 'ring-2 ring-blue-500/30' : ''}`}
                            >
                                <button
                                    onClick={() => {
                                        setExpandedId(isExpanded ? null : message.id);
                                        if (!message.isRead) markAsRead(message.id);
                                    }}
                                    className="w-full p-5 text-left hover:bg-white/5 transition-colors"
                                >
                                    <div className="flex items-start gap-4">
                                        <div className={`w-10 h-10 rounded-full ${styles.iconBg} flex items-center justify-center text-white flex-shrink-0`}>
                                            <span>{styles.icon}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-semibold text-white">{message.title}</h3>
                                                {!message.isRead && (
                                                    <span className="px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full">New</span>
                                                )}
                                            </div>
                                            <p className="text-sm text-zinc-400">
                                                {message.createdAt.toLocaleDateString()} at {message.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                            {!isExpanded && (
                                                <p className="text-sm text-zinc-300 mt-2 line-clamp-2">
                                                    {message.content.substring(0, 120)}
                                                    {message.content.length > 120 ? '...' : ''}
                                                </p>
                                            )}
                                        </div>
                                        <svg
                                            className={`w-5 h-5 text-zinc-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </button>

                                {isExpanded && (
                                    <div className="px-5 pb-5 border-t border-zinc-700/50">
                                        <div className="pt-4 pl-14">
                                            <p className="text-zinc-300 whitespace-pre-wrap">{message.content}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Contact Support */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Need Help?</h3>
                <p className="text-zinc-400 text-sm mb-4">
                    If you have any questions or issues, feel free to reach out to our support team.
                </p>
                <a
                    href="mailto:support@papergrade.in"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Contact Support
                </a>
            </div>
        </div>
    );
}
