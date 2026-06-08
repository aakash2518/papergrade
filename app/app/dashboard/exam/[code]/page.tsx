'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

interface Exam {
    id: string;
    code: string;
    teacherId: string;
    teacherName: string;
    title: string;
    questionPaperPath: string;
    duration: { hours: number; minutes: number };
    expiresAt: Date;
    status: string;
}

export default function ExamTakePage() {
    const params = useParams();
    const router = useRouter();
    const code = params.code as string;
    const { user } = useAuth();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [exam, setExam] = useState<Exam | null>(null);
    const [questionPaperUrl, setQuestionPaperUrl] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [examStarted, setExamStarted] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const [file, setFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    // Fetch exam data
    useEffect(() => {
        const fetchExam = async () => {
            try {
                const examQuery = query(
                    collection(db, 'exams'),
                    where('code', '==', code.toUpperCase())
                );
                const snapshot = await getDocs(examQuery);

                if (snapshot.empty) {
                    setError('Exam not found. Please check the code.');
                    setLoading(false);
                    return;
                }

                const examDoc = snapshot.docs[0];
                const data = examDoc.data();

                // Support both old (questionPaperUrl) and new (questionPaperPath) field names
                const qpPath = data.questionPaperPath || data.questionPaperUrl;

                const examData: Exam = {
                    id: examDoc.id,
                    code: data.code,
                    teacherId: data.teacherId,
                    teacherName: data.teacherName,
                    title: data.title,
                    questionPaperPath: qpPath,
                    duration: data.duration,
                    expiresAt: data.expiresAt.toDate ? data.expiresAt.toDate() : new Date(data.expiresAt),
                    status: data.status
                };

                // Check if exam has expired
                if (new Date() > examData.expiresAt) {
                    setError('This exam has ended.');
                    setLoading(false);
                    return;
                }

                setExam(examData);

                // Fetch signed URL for question paper
                if (qpPath && !qpPath.startsWith('http')) {
                    try {
                        const signedRes = await fetch(`/api/exam/signed-url?path=${encodeURIComponent(qpPath)}`);
                        if (signedRes.ok) {
                            const { signedUrl } = await signedRes.json();
                            setQuestionPaperUrl(signedUrl);
                        }
                    } catch (err) {
                        console.error('Error fetching signed URL:', err);
                    }
                } else {
                    // Old exams might have full URLs
                    setQuestionPaperUrl(qpPath);
                }

                setLoading(false);
            } catch (err) {
                console.error('Error fetching exam:', err);
                setError('Failed to load exam');
                setLoading(false);
            }
        };

        fetchExam();
    }, [code]);

    // Timer logic
    useEffect(() => {
        if (!examStarted || !exam) return;

        const endTime = exam.expiresAt.getTime();

        const interval = setInterval(() => {
            const now = Date.now();
            const remaining = Math.max(0, endTime - now);
            setTimeLeft(remaining);

            // Time's up
            if (remaining === 0) {
                clearInterval(interval);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [examStarted, exam]);

    const startExam = async () => {
        if (!user || !exam) return;

        try {
            // Add user to participants
            const examRef = doc(db, 'exams', exam.id);
            await updateDoc(examRef, {
                participants: arrayUnion(user.uid)
            });

            setExamStarted(true);
        } catch (err) {
            console.error('Error starting exam:', err);
            setError('Failed to start exam');
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            if (selectedFile.size > 20 * 1024 * 1024) {
                setError('File size must be less than 20MB');
                return;
            }
            setFile(selectedFile);
            setError('');
        }
    };

    const handleSubmitClick = () => {
        if (!file) {
            setError('Please upload your answer sheet first');
            return;
        }
        setShowConfirmModal(true);
    };

    const submitExam = async () => {
        if (!user || !exam || !file) {
            setError('Please upload your answer sheet');
            return;
        }

        setShowConfirmModal(false);
        setSubmitting(true);

        try {
            // Upload answer sheet via API
            const formData = new FormData();
            formData.append('file', file);
            formData.append('examCode', exam.code);
            formData.append('type', 'answer_sheet');
            formData.append('userId', user.uid);

            const uploadRes = await fetch('/api/exam/upload', {
                method: 'POST',
                body: formData
            });

            if (!uploadRes.ok) {
                const err = await uploadRes.json();
                throw new Error(err.error || 'Upload failed');
            }

            const { filePath: answerSheetPath } = await uploadRes.json();

            // Create submission
            await addDoc(collection(db, 'exam_submissions'), {
                examId: exam.id,
                examCode: exam.code,
                studentId: user.uid,
                studentName: user.displayName || 'Student',
                submittedAt: serverTimestamp(),
                answerSheetPath,
                status: 'pending'
            });

            setSubmitted(true);
        } catch (err: any) {
            console.error('Error submitting:', err);
            setError('Failed to submit. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const formatTime = (ms: number) => {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    // Error state
    if (error && !exam) {
        return (
            <div className="max-w-lg mx-auto text-center py-20">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-600/20 flex items-center justify-center">
                    <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">Exam Not Found</h1>
                <p className="text-zinc-400 mb-6">{error}</p>
                <button
                    onClick={() => router.push('/dashboard/exam')}
                    className="px-6 py-3 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 transition-colors"
                >
                    Back to Exam Center
                </button>
            </div>
        );
    }

    // Submitted state
    if (submitted) {
        return (
            <div className="max-w-lg mx-auto text-center py-20">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-600/20 flex items-center justify-center">
                    <svg className="w-10 h-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">Exam Submitted!</h1>
                <p className="text-zinc-400 mb-6">Your answer sheet has been submitted successfully. Your teacher will share results once grading is complete.</p>
                <button
                    onClick={() => router.push('/dashboard/exam')}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-500 transition-colors"
                >
                    Back to Exam Center
                </button>
            </div>
        );
    }

    // Pre-exam state
    if (!examStarted && exam) {
        return (
            <div className="max-w-lg mx-auto space-y-8">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-white mb-2">{exam.title}</h1>
                    <p className="text-zinc-400">Created by {exam.teacherName}</p>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <span className="text-zinc-400">Duration</span>
                        <span className="text-white font-medium">
                            {exam.duration.hours}h {exam.duration.minutes}m
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-zinc-400">Exam Code</span>
                        <span className="text-white font-mono">{exam.code}</span>
                    </div>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                    <h3 className="font-semibold text-amber-400 mb-2">Before you start:</h3>
                    <ul className="text-sm text-amber-300/80 space-y-1">
                        <li>• Make sure you have a stable internet connection</li>
                        <li>• Timer will start once you begin</li>
                        <li>• You can submit in the last 5 minutes</li>
                    </ul>
                </div>

                <button
                    onClick={startExam}
                    className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg shadow-blue-500/25"
                >
                    Start Exam
                </button>
            </div>
        );
    }

    // Exam in progress
    return (
        <div className="space-y-6">
            {/* Timer Header */}
            <div className={`sticky top-0 z-50 bg-zinc-900/95 backdrop-blur border-b border-zinc-800 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-4 ${timeLeft <= 5 * 60 * 1000 ? 'border-red-500/50' : ''}`}>
                <div className="flex items-center justify-between max-w-4xl mx-auto">
                    <div>
                        <h2 className="text-lg font-bold text-white">{exam?.title}</h2>
                        <p className="text-sm text-zinc-400">Exam in progress</p>
                    </div>
                    <div className={`text-3xl font-mono font-bold ${timeLeft <= 5 * 60 * 1000 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
                        {formatTime(timeLeft)}
                    </div>
                </div>
            </div>

            {/* Question Paper */}
            <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-zinc-700 flex items-center justify-between">
                    <h3 className="font-semibold text-white flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Question Paper
                    </h3>
                    {questionPaperUrl && (
                        <a
                            href={questionPaperUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                            Open in new tab
                        </a>
                    )}
                </div>
                <div className="aspect-[3/4] w-full">
                    {questionPaperUrl ? (
                        <iframe
                            src={questionPaperUrl}
                            className="w-full h-full"
                            title="Question Paper"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-500">
                            <div className="w-8 h-8 border-4 border-zinc-600 border-t-white rounded-full animate-spin"></div>
                        </div>
                    )}
                </div>
            </div>

            {/* Submit Section - Always Visible */}
            <div className={`bg-zinc-900/80 border rounded-2xl p-6 space-y-4 ${timeLeft <= 5 * 60 * 1000 ? 'border-red-500/50' : 'border-zinc-700'}`}>
                <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${timeLeft <= 5 * 60 * 1000 ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>
                        <svg className={`w-6 h-6 ${timeLeft <= 5 * 60 * 1000 ? 'text-red-400' : 'text-emerald-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="font-bold text-white">Submit Your Answer Sheet</h3>
                        <p className="text-zinc-400 text-sm">
                            {timeLeft <= 5 * 60 * 1000
                                ? '⚠️ Less than 5 minutes remaining!'
                                : 'Upload and submit when you\'re ready'}
                        </p>
                    </div>
                </div>

                <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${file
                        ? 'border-green-500/50 bg-green-500/10'
                        : 'border-zinc-600 hover:bg-zinc-800 hover:border-zinc-500'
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
                            <svg className="w-10 h-10 mx-auto text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <p className="text-white font-medium">{file.name}</p>
                            <p className="text-green-400 text-sm">Ready to submit</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <svg className="w-10 h-10 mx-auto text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-white">Click to upload your answer sheet</p>
                            <p className="text-zinc-500 text-sm">Supports PDF, JPG, PNG (max 20MB)</p>
                        </div>
                    )}
                </div>

                {error && (
                    <p className="text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </p>
                )}

                <button
                    onClick={handleSubmitClick}
                    disabled={!file || submitting}
                    className={`w-full py-4 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${file
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-zinc-700 text-zinc-400'
                        }`}
                >
                    {submitting ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            Submitting...
                        </>
                    ) : (
                        <>
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Submit Answer Sheet
                        </>
                    )}
                </button>
            </div>

            {/* Confirmation Modal */}
            {showConfirmModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl max-w-md w-full p-6 space-y-6">
                        <div className="text-center space-y-4">
                            <div className="w-16 h-16 mx-auto bg-yellow-500/20 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-white">Submit Your Exam?</h2>
                            <p className="text-zinc-400">
                                Are you sure you want to submit your answer sheet?
                                <span className="text-yellow-400 font-medium"> This action cannot be undone.</span>
                            </p>
                        </div>

                        <div className="p-4 bg-zinc-800/50 rounded-xl">
                            <div className="flex items-center gap-3">
                                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-white font-medium truncate">{file?.name}</span>
                            </div>
                            <p className="text-zinc-500 text-sm mt-2">Time remaining: {formatTime(timeLeft)}</p>
                        </div>

                        <div className="flex gap-4">
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                className="flex-1 py-3 bg-zinc-700 text-white font-medium rounded-xl hover:bg-zinc-600 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={submitExam}
                                className="flex-1 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-500 transition-colors"
                            >
                                Yes, Submit
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

