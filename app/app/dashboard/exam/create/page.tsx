'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { WarningModal, SuccessModal, ErrorModal } from '@/app/components/PopupModal';

// Generate random 6-char code
function generateExamCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

export default function CreateExamPage() {
    const router = useRouter();
    const { user } = useAuth();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [title, setTitle] = useState('');
    const [submissionTime, setSubmissionTime] = useState<5 | 10 | 15>(10);
    const [scheduleType, setScheduleType] = useState<'now' | 'later'>('now');
    const [scheduledDate, setScheduledDate] = useState('');
    const [scheduledTime, setScheduledTime] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [createdExam, setCreatedExam] = useState<{ code: string; url: string; startsAt: Date } | null>(null);

    // Modal state
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorModalTitle, setErrorModalTitle] = useState('');
    const [errorModalMessage, setErrorModalMessage] = useState('');

    // Get today and tomorrow for date constraints
    const getTodayDate = () => {
        const now = new Date();
        return now.toISOString().split('T')[0];
    };

    const getMaxDate = () => {
        const max = new Date();
        max.setDate(max.getDate() + 1); // Tomorrow
        return max.toISOString().split('T')[0];
    };

    // Validate date selection
    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedDate = e.target.value;
        const today = getTodayDate();
        const maxDate = getMaxDate();

        // Check if date is in the past
        if (selectedDate < today) {
            setErrorModalTitle('Invalid Date');
            setErrorModalMessage('You cannot schedule an exam in the past. Please select today or tomorrow.');
            setShowErrorModal(true);
            return;
        }

        // Check if date is too far in future
        if (selectedDate > maxDate) {
            setErrorModalTitle('Date Too Far');
            setErrorModalMessage('Exams can only be scheduled up to 24 hours in advance. Please select today or tomorrow.');
            setShowErrorModal(true);
            return;
        }

        setScheduledDate(selectedDate);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            if (selectedFile.size > 10 * 1024 * 1024) {
                setError('File size must be less than 10MB');
                return;
            }
            setFile(selectedFile);
            setError('');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            setError('You must be logged in');
            return;
        }
        if (!title.trim()) {
            setError('Please enter an exam title');
            return;
        }
        if (!file) {
            setError('Please upload a question paper');
            return;
        }

        // Validate scheduled time if scheduling for later
        let startsAt = new Date();
        if (scheduleType === 'later') {
            if (!scheduledDate || !scheduledTime) {
                setError('Please select a date and time for the exam');
                return;
            }
            startsAt = new Date(`${scheduledDate}T${scheduledTime}`);
            const now = new Date();
            const maxSchedule = new Date(now.getTime() + 24 * 60 * 60 * 1000);

            if (startsAt <= now) {
                setErrorModalTitle('Invalid Time');
                setErrorModalMessage('The scheduled time has already passed. Please select a future time.');
                setShowErrorModal(true);
                return;
            }
            if (startsAt > maxSchedule) {
                setErrorModalTitle('Too Far in Advance');
                setErrorModalMessage('Exams can only be scheduled up to 24 hours in advance.');
                setShowErrorModal(true);
                return;
            }
        }

        setLoading(true);
        setError('');

        try {
            // Generate unique code
            const examCode = generateExamCode();

            // Upload question paper via API
            const formData = new FormData();
            formData.append('file', file);
            formData.append('examCode', examCode);
            formData.append('type', 'question_paper');
            formData.append('userId', user.uid);

            const uploadRes = await fetch('/api/exam/upload', {
                method: 'POST',
                body: formData
            });

            if (!uploadRes.ok) {
                const err = await uploadRes.json();
                throw new Error(err.error || 'Upload failed');
            }

            const { filePath: questionPaperPath } = await uploadRes.json();

            // Calculate expiry time (starts at + submission time)
            const expiresAt = new Date(startsAt.getTime() + submissionTime * 60 * 1000);

            // Create exam document
            const examData = {
                code: examCode,
                teacherId: user.uid,
                teacherName: user.displayName || 'Teacher',
                title: title.trim(),
                questionPaperPath,
                submissionTime,
                startsAt,
                expiresAt,
                duration: { hours: 0, minutes: submissionTime },
                createdAt: serverTimestamp(),
                status: scheduleType === 'now' ? 'active' : 'scheduled',
                shareResults: false,
                participants: []
            };

            await addDoc(collection(db, 'exams'), examData);

            // Show success with code
            const examUrl = `${window.location.origin}/dashboard/exam/${examCode}`;
            setCreatedExam({ code: examCode, url: examUrl, startsAt });

        } catch (err: any) {
            setError(err.message || 'Failed to create exam');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    // Success state
    if (createdExam) {
        return (
            <div className="max-w-2xl mx-auto space-y-8">
                <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-600/20 flex items-center justify-center">
                        <svg className="w-10 h-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Exam Created!</h1>
                    <p className="text-zinc-400">Share this code with your students</p>
                </div>

                {/* Exam Code Display */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
                    <p className="text-zinc-500 text-sm mb-4">EXAM CODE</p>
                    <div className="text-6xl font-mono font-bold tracking-[0.3em] text-white mb-6">
                        {createdExam.code}
                    </div>
                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={() => copyToClipboard(createdExam.code)}
                            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-500 transition-colors flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                            </svg>
                            Copy Code
                        </button>
                        <button
                            onClick={() => copyToClipboard(createdExam.url)}
                            className="px-6 py-3 bg-zinc-800 text-white rounded-xl font-medium hover:bg-zinc-700 transition-colors flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            Copy Link
                        </button>
                    </div>
                </div>

                {/* Exam Details */}
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-white">Exam Details</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-zinc-500">Title</p>
                            <p className="text-white">{title}</p>
                        </div>
                        <div>
                            <p className="text-zinc-500">Submission Time</p>
                            <p className="text-white">{submissionTime} minutes</p>
                        </div>
                        <div>
                            <p className="text-zinc-500">Starts At</p>
                            <p className="text-white">
                                {scheduleType === 'now' ? 'Now' : createdExam.startsAt.toLocaleString()}
                            </p>
                        </div>
                        <div>
                            <p className="text-zinc-500">Status</p>
                            <p className={`font-medium ${scheduleType === 'now' ? 'text-green-400' : 'text-amber-400'}`}>
                                {scheduleType === 'now' ? 'Active Now' : 'Scheduled'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                    <button
                        onClick={() => router.push('/dashboard/exam')}
                        className="flex-1 py-3 bg-zinc-800 text-white rounded-xl font-medium hover:bg-zinc-700 transition-colors"
                    >
                        Back to Exam Center
                    </button>
                    <button
                        onClick={() => router.push(`/dashboard/exam/${createdExam.code}/manage`)}
                        className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-500 transition-colors"
                    >
                        Manage Exam
                    </button>
                </div>
            </div>
        );
    }

    return (
        <>
            {/* Warning Modal */}
            <WarningModal
                isOpen={showErrorModal}
                onClose={() => setShowErrorModal(false)}
                title={errorModalTitle}
                message={errorModalMessage}
            />

            <div className="max-w-2xl mx-auto space-y-8">
                {/* Header */}
                <div>
                    <button
                        onClick={() => router.back()}
                        className="text-zinc-400 hover:text-white mb-4 flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-3xl font-bold text-white mb-2">Create New Exam</h1>
                    <p className="text-zinc-400">Upload your question paper and set the submission time</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">
                            Exam Title
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Mathematics Mid-Term Exam"
                            className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>

                    {/* Question Paper Upload */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">
                            Question Paper
                        </label>
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${file
                                ? 'border-green-500/50 bg-green-500/10'
                                : 'border-zinc-700 hover:border-blue-500/50 hover:bg-blue-500/5'
                                }`}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                            {file ? (
                                <div className="space-y-2">
                                    <div className="w-12 h-12 mx-auto rounded-full bg-green-600/20 flex items-center justify-center">
                                        <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                    <p className="text-white font-medium">{file.name}</p>
                                    <p className="text-zinc-500 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="w-12 h-12 mx-auto rounded-full bg-zinc-800 flex items-center justify-center">
                                        <svg className="w-6 h-6 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                    </div>
                                    <p className="text-white">Click to upload question paper</p>
                                    <p className="text-zinc-500 text-sm">PDF, JPG, or PNG (max 10MB)</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Submission Time Limit */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">
                            Submission Time Limit
                        </label>
                        <p className="text-zinc-500 text-sm mb-3">How long do students have to submit their answer sheet?</p>
                        <div className="grid grid-cols-3 gap-4">
                            {[5, 10, 15].map((mins) => (
                                <button
                                    key={mins}
                                    type="button"
                                    onClick={() => setSubmissionTime(mins as 5 | 10 | 15)}
                                    className={`py-4 rounded-xl font-bold text-xl transition-all ${submissionTime === mins
                                        ? 'bg-blue-600 text-white border-2 border-blue-400 shadow-lg shadow-blue-500/30'
                                        : 'bg-zinc-800 text-zinc-300 border-2 border-zinc-700 hover:border-zinc-600'
                                        }`}
                                >
                                    {mins} min
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Schedule Options */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">
                            When should the exam start?
                        </label>
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <button
                                type="button"
                                onClick={() => setScheduleType('now')}
                                className={`py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${scheduleType === 'now'
                                    ? 'bg-green-600 text-white border-2 border-green-400'
                                    : 'bg-zinc-800 text-zinc-300 border-2 border-zinc-700 hover:border-zinc-600'
                                    }`}
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                Start Now
                            </button>
                            <button
                                type="button"
                                onClick={() => setScheduleType('later')}
                                className={`py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${scheduleType === 'later'
                                    ? 'bg-amber-600 text-white border-2 border-amber-400'
                                    : 'bg-zinc-800 text-zinc-300 border-2 border-zinc-700 hover:border-zinc-600'
                                    }`}
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Schedule Later
                            </button>
                        </div>

                        {/* Scheduled Date/Time picker */}
                        {scheduleType === 'later' && (
                            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 space-y-4">
                                <p className="text-zinc-400 text-sm">Schedule up to 24 hours in advance</p>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs text-zinc-500 mb-1">Date</label>
                                        <input
                                            type="date"
                                            value={scheduledDate}
                                            onChange={handleDateChange}
                                            min={getTodayDate()}
                                            max={getMaxDate()}
                                            className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white focus:border-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-zinc-500 mb-1">Time</label>
                                        <input
                                            type="time"
                                            value={scheduledTime}
                                            onChange={(e) => setScheduledTime(e.target.value)}
                                            className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white focus:border-blue-500 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                Creating Exam...
                            </>
                        ) : (
                            <>
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                {scheduleType === 'now' ? 'Create & Start Exam' : 'Schedule Exam'}
                            </>
                        )}
                    </button>
                </form>
            </div>
        </>
    );
}
