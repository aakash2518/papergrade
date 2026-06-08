'use client';

import { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useAuth } from '@/context/AuthContext';
import { useSearchParams } from 'next/navigation';
import { SuccessModal, ErrorModal } from '@/app/components/PopupModal';

interface Transaction {
    id: string;
    type: string;
    credits: number;
    createdAt: any;
    razorpay_payment_id?: string;
}

export default function CreditsPage() {
    const { user, loading: authLoading } = useAuth();
    const [credits, setCredits] = useState<number>(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [purchasing, setPurchasing] = useState<string | null>(null);
    const searchParams = useSearchParams();

    // Modal states
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [modalTitle, setModalTitle] = useState('');
    const [modalMessage, setModalMessage] = useState('');

    // Handle payment callback status
    useEffect(() => {
        const status = searchParams.get('status');
        const creditsAdded = searchParams.get('credits');

        if (status === 'success' && creditsAdded) {
            setModalTitle('Payment Successful!');
            setModalMessage(`${creditsAdded} credits have been added to your account. Thank you for your purchase!`);
            setShowSuccessModal(true);
            window.history.replaceState({}, '', '/dashboard/credits');
        } else if (status === 'failed') {
            setModalTitle('Payment Failed');
            setModalMessage('Your payment could not be processed. Please try again or contact support if the issue persists.');
            setShowErrorModal(true);
            window.history.replaceState({}, '', '/dashboard/credits');
        } else if (status === 'invalid') {
            setModalTitle('Invalid Payment');
            setModalMessage('The payment signature could not be verified. Please contact support@papergrade.in for assistance.');
            setShowErrorModal(true);
            window.history.replaceState({}, '', '/dashboard/credits');
        } else if (status === 'error') {
            setModalTitle('Something Went Wrong');
            setModalMessage('An unexpected error occurred. Please try again or contact support.');
            setShowErrorModal(true);
            window.history.replaceState({}, '', '/dashboard/credits');
        }
    }, [searchParams]);

    useEffect(() => {
        if (authLoading || !user) return;

        const fetchData = async () => {
            // Get current credits
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                setCredits(userDoc.data()?.credits || 0);
            }

            // Get transaction history
            try {
                const txQuery = query(
                    collection(db, 'transactions'),
                    where('userId', '==', user.uid),
                    orderBy('createdAt', 'desc')
                );
                const txSnapshot = await getDocs(txQuery);
                const txList: Transaction[] = [];
                txSnapshot.forEach((doc) => {
                    txList.push({
                        id: doc.id,
                        ...doc.data(),
                    } as Transaction);
                });
                setTransactions(txList);
            } catch (err) {
                // Silent fail
            }

            setLoading(false);
        };

        fetchData();
    }, [user, authLoading]);

    const handlePurchase = async (plan: 'basic' | 'pro' | 'enterprise') => {
        if (!user) return;

        setPurchasing(plan);

        try {
            // Create payment link
            const res = await fetch('/api/payments/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plan,
                    userId: user.uid,
                    userEmail: user.email,
                    userName: user.displayName,
                }),
            });

            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to create payment');
            }

            const data = await res.json();

            // Redirect to Razorpay hosted checkout
            window.location.href = data.paymentUrl;

        } catch (err: any) {
            setModalTitle('Order Failed');
            setModalMessage(err.message || 'Could not create your order. Please try again.');
            setShowErrorModal(true);
            setPurchasing(null);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            {/* Success Modal */}
            <SuccessModal
                isOpen={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                title={modalTitle}
                message={modalMessage}
                buttonText="Continue"
            />

            {/* Error Modal */}
            <ErrorModal
                isOpen={showErrorModal}
                onClose={() => setShowErrorModal(false)}
                title={modalTitle}
                message={modalMessage}
                buttonText="Try Again"
            />

            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Credits</h1>
                        <p className="text-zinc-400">View your credit balance and purchase history</p>
                    </div>
                </div>

                {/* Credit Balance Card */}
                <div className="p-8 rounded-2xl bg-gradient-to-br from-blue-900/30 to-purple-900/30 border border-blue-500/50">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-zinc-400 text-sm mb-1">Available Credits</p>
                            <p className="text-6xl font-bold text-white">{credits}</p>
                        </div>
                        <div className="w-20 h-20 rounded-full bg-blue-600/20 flex items-center justify-center">
                            <span className="text-4xl">💎</span>
                        </div>
                    </div>
                </div>

                {/* Buy Credits Section */}
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-white">Buy Credits</h2>
                    <div className="grid md:grid-cols-3 gap-6">
                        {/* Basic Pack */}
                        <div className="group p-6 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-900/50">
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-white">Basic</h3>
                                <p className="text-zinc-500 text-sm">Try it out</p>
                            </div>
                            <div className="mb-4">
                                <span className="text-4xl font-bold text-white">₹30</span>
                            </div>
                            <p className="text-zinc-400 text-sm mb-6">30 evaluation credits</p>
                            <button
                                onClick={() => handlePurchase('basic')}
                                disabled={purchasing !== null}
                                className="w-full py-3 rounded-xl bg-zinc-800 text-white font-bold hover:bg-zinc-700 transition-all duration-300 border border-zinc-700 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {purchasing === 'basic' ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Redirecting...
                                    </span>
                                ) : 'Buy Now'}
                            </button>
                        </div>

                        {/* Pro Pack */}
                        <div className="group p-6 rounded-2xl bg-gradient-to-br from-blue-900/40 to-purple-900/40 border-2 border-blue-500/60 relative transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl hover:shadow-blue-500/30">
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                                <span className="bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase shadow-lg">
                                    ✨ Popular
                                </span>
                            </div>
                            <div className="mb-4 mt-2">
                                <h3 className="text-lg font-bold text-white">Pro</h3>
                                <p className="text-zinc-400 text-sm">Best value</p>
                            </div>
                            <div className="mb-4">
                                <span className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">₹80</span>
                                <span className="text-zinc-500 text-sm ml-2 line-through">₹100</span>
                            </div>
                            <p className="text-zinc-300 text-sm mb-6">100 evaluation credits</p>
                            <button
                                onClick={() => handlePurchase('pro')}
                                disabled={purchasing !== null}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 text-white font-bold hover:scale-[1.02] transition-all duration-300 shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {purchasing === 'pro' ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Redirecting...
                                    </span>
                                ) : 'Buy Now'}
                            </button>
                        </div>

                        {/* Enterprise Edition */}
                        <div className="group p-6 rounded-2xl bg-gradient-to-br from-emerald-900/30 to-green-900/20 border border-emerald-500/40 relative transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-500/20 hover:border-emerald-400/60">
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                                <span className="bg-gradient-to-r from-emerald-500 to-green-400 text-white text-xs font-bold px-3 py-1 rounded-full uppercase shadow-lg">
                                    🚀 Best Deal
                                </span>
                            </div>
                            <div className="mb-4 mt-2">
                                <h3 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-300">Enterprise</h3>
                                <p className="text-zinc-400 text-sm">For power users</p>
                            </div>
                            <div className="mb-4">
                                <span className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-300">₹800</span>
                                <span className="text-zinc-500 text-sm ml-2 line-through">₹1000</span>
                            </div>
                            <p className="text-zinc-300 text-sm mb-4">1000 evaluation credits</p>
                            <ul className="space-y-2 mb-6">
                                <li className="flex items-center gap-2 text-emerald-400 text-sm">
                                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Bulk sheet evaluation
                                </li>
                                <li className="flex items-center gap-2 text-emerald-400 text-sm">
                                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Priority support
                                </li>
                            </ul>
                            <button
                                onClick={() => handlePurchase('enterprise')}
                                disabled={purchasing !== null}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-bold hover:scale-[1.02] transition-all duration-300 shadow-lg shadow-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {purchasing === 'enterprise' ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        Redirecting...
                                    </span>
                                ) : 'Buy Now'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Transaction History */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
                    <h2 className="text-xl font-bold text-white mb-6">Transaction History</h2>

                    {transactions.length === 0 ? (
                        <div className="text-center py-12 border-2 border-dashed border-zinc-800 rounded-xl">
                            <p className="text-zinc-500">No transactions yet</p>
                            <p className="mt-2 text-zinc-600 text-sm">Your purchase history will appear here</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {transactions.map((tx) => {
                                const date = tx.createdAt?.toDate?.() || new Date(tx.createdAt) || new Date();
                                const isCredit = tx.type === 'purchase' || tx.type === 'claim' || tx.credits > 0;

                                return (
                                    <div key={tx.id} className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-xl">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCredit ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'}`}>
                                                {isCredit ? '+' : '-'}
                                            </div>
                                            <div>
                                                <p className="text-white font-medium capitalize">{tx.type}</p>
                                                <p className="text-zinc-500 text-xs">{date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                            </div>
                                        </div>
                                        <span className={`text-lg font-bold ${isCredit ? 'text-green-400' : 'text-red-400'}`}>
                                            {isCredit ? '+' : '-'}{Math.abs(tx.credits)} credits
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Secure Payment Notice */}
                <div className="flex items-center justify-center gap-2 text-zinc-500 text-sm">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Secure payments powered by Razorpay
                </div>
            </div>
        </>
    );
}
