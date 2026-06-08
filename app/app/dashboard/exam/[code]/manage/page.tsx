'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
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
    shareResults: boolean;
    participants: string[];
}

interface Submission {
    id: string;
    studentId: string;
    studentName: string;
    submittedAt: Date;
    answerSheetPath: string;
    answerSheetUrl?: string;
    evaluatedReportUrl?: string;
    status: string;
    score?: number;
}

export default function ManageExamPage() {
    const params = useParams();
    const router = useRouter();
    const code = params.code as string;
    const { user } = useAuth();

    const [exam, setExam] = useState<Exam | null>(null);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [loading, setLoading] = useState(true);
    const [grading, setGrading] = useState(false);
    const [error, setError] = useState('');
    const [gradingProgress, setGradingProgress] = useState<{ current: number; total: number; currentStudent: string }>({ current: 0, total: 0, currentStudent: '' });
    const [selectedResult, setSelectedResult] = useState<any>(null);
    const [showParticipantsModal, setShowParticipantsModal] = useState(false);
    const [participantSearch, setParticipantSearch] = useState('');
    const [participantsData, setParticipantsData] = useState<Array<{ id: string; name: string; hasSubmitted: boolean }>>([]);
    const [questionPaperUrl, setQuestionPaperUrl] = useState<string>('');
    const [pythonEvalRunning, setPythonEvalRunning] = useState(false);
    const [pythonEvalStatus, setPythonEvalStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle');

    // Trigger Python evaluation server for detailed AI grading with PDF reports
    const triggerPythonEvaluation = async () => {
        if (!exam || pythonEvalRunning) return;

        setPythonEvalRunning(true);
        setPythonEvalStatus('running');

        try {
            const response = await fetch('/api/exam/trigger-python-eval', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ examId: exam.id })
            });

            if (response.ok) {
                setPythonEvalStatus('success');
                // Refresh after a short delay to allow evaluation to complete
                setTimeout(() => {
                    window.location.reload();
                }, 3000);
            } else {
                setPythonEvalStatus('error');
            }
        } catch (err) {
            console.error('Error triggering Python evaluation:', err);
            setPythonEvalStatus('error');
        } finally {
            setPythonEvalRunning(false);
        }
    };

    // Fetch signed URL for a file
    const getSignedUrl = async (path: string): Promise<string> => {
        if (!path || path.startsWith('http')) return path;
        try {
            const res = await fetch(`/api/exam/signed-url?path=${encodeURIComponent(path)}`);
            if (res.ok) {
                const { signedUrl } = await res.json();
                return signedUrl;
            }
        } catch (err) {
            console.error('Error getting signed URL:', err);
        }
        return path;
    };

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;

            try {
                // Fetch exam
                const examQuery = query(
                    collection(db, 'exams'),
                    where('code', '==', code.toUpperCase())
                );
                const examSnapshot = await getDocs(examQuery);

                if (examSnapshot.empty) {
                    setError('Exam not found');
                    setLoading(false);
                    return;
                }

                const examDoc = examSnapshot.docs[0];
                const examData = examDoc.data();

                // Check if user is the teacher
                if (examData.teacherId !== user.uid) {
                    setError('You do not have access to manage this exam');
                    setLoading(false);
                    return;
                }

                setExam({
                    id: examDoc.id,
                    code: examData.code,
                    teacherId: examData.teacherId,
                    teacherName: examData.teacherName,
                    title: examData.title,
                    questionPaperPath: examData.questionPaperPath || examData.questionPaperUrl,
                    duration: examData.duration,
                    expiresAt: examData.expiresAt.toDate ? examData.expiresAt.toDate() : new Date(examData.expiresAt),
                    status: examData.status,
                    shareResults: examData.shareResults || false,
                    participants: examData.participants || []
                });

                // Fetch question paper URL
                const qpPath = examData.questionPaperPath || examData.questionPaperUrl;
                if (qpPath) {
                    const qpUrl = await getSignedUrl(qpPath);
                    setQuestionPaperUrl(qpUrl);
                }

                // Fetch submissions
                const subQuery = query(
                    collection(db, 'exam_submissions'),
                    where('examCode', '==', code.toUpperCase())
                );
                const subSnapshot = await getDocs(subQuery);
                const subs: Submission[] = [];

                for (const docSnap of subSnapshot.docs) {
                    const data = docSnap.data();
                    const answerSheetPath = data.answerSheetPath || data.answerSheetUrl;
                    const answerSheetUrl = await getSignedUrl(answerSheetPath);

                    subs.push({
                        id: docSnap.id,
                        studentId: data.studentId,
                        studentName: data.studentName,
                        submittedAt: data.submittedAt?.toDate() || new Date(),
                        answerSheetPath,
                        answerSheetUrl,
                        evaluatedReportUrl: data.evaluated_report_url || null,
                        status: data.status,
                        score: data.score
                    });
                }
                setSubmissions(subs);

                // Generate participant data
                const submittedStudentIds = new Set(subs.map(s => s.studentId));
                const submittedStudentNames: Record<string, string> = {};
                subs.forEach(s => { submittedStudentNames[s.studentId] = s.studentName; });

                const participantsList = (examData.participants || []).map((pid: string) => ({
                    id: pid,
                    name: submittedStudentNames[pid] || `Participant ${pid.substring(0, 6)}...`,
                    hasSubmitted: submittedStudentIds.has(pid)
                }));
                setParticipantsData(participantsList);

            } catch (err) {
                console.error('Error:', err);
                setError('Failed to load exam data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [code, user]);

    const toggleShareResults = async () => {
        if (!exam) return;

        try {
            const examRef = doc(db, 'exams', exam.id);
            await updateDoc(examRef, {
                shareResults: !exam.shareResults
            });
            setExam({ ...exam, shareResults: !exam.shareResults });
        } catch (err) {
            console.error('Error toggling share:', err);
        }
    };

    const gradeAllSubmissions = async () => {
        if (!exam || grading) return;

        setGrading(true);
        setError('');

        const pendingSubmissions = submissions.filter(s => s.status === 'pending');
        setGradingProgress({ current: 0, total: pendingSubmissions.length, currentStudent: '' });

        try {
            let successCount = 0;
            let errorCount = 0;

            for (let i = 0; i < submissions.length; i++) {
                const sub = submissions[i];
                if (sub.status === 'pending') {
                    try {
                        setGradingProgress(prev => ({ ...prev, currentStudent: sub.studentName }));
                        console.log(`Grading submission ${sub.id}...`);

                        const response = await fetch('/api/exam/grade', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                examId: exam.id,
                                examCode: exam.code,
                                submissionId: sub.id,
                                questionPaperPath: exam.questionPaperPath,
                                answerSheetPath: sub.answerSheetPath,
                                teacherId: user?.uid
                            })
                        });

                        if (response.ok) {
                            const data = await response.json();
                            console.log(`Graded ${sub.studentName}:`, data.result?.total_score);
                            successCount++;
                            setGradingProgress(prev => ({ ...prev, current: prev.current + 1 }));
                        } else {
                            const errData = await response.json();
                            console.error(`Failed to grade ${sub.studentName}:`, errData.error);

                            if (errData.code === 'NO_CREDITS') {
                                setError('Not enough credits to grade all submissions');
                                break;
                            }
                            errorCount++;
                        }
                    } catch (subError) {
                        console.error(`Error grading ${sub.studentName}:`, subError);
                        errorCount++;
                    }
                }
            }

            // Refresh submissions to get updated status
            const subQuery = query(
                collection(db, 'exam_submissions'),
                where('examCode', '==', code.toUpperCase())
            );
            const subSnapshot = await getDocs(subQuery);
            const subs: Submission[] = [];

            for (const docSnap of subSnapshot.docs) {
                const data = docSnap.data();
                const answerSheetPath = data.answerSheetPath || data.answerSheetUrl;
                const answerSheetUrl = await getSignedUrl(answerSheetPath);

                subs.push({
                    id: docSnap.id,
                    studentId: data.studentId,
                    studentName: data.studentName,
                    submittedAt: data.submittedAt?.toDate() || new Date(),
                    answerSheetPath,
                    answerSheetUrl,
                    status: data.status,
                    score: data.score
                });
            }
            setSubmissions(subs);

            if (errorCount > 0) {
                setError(`Graded ${successCount} submissions. ${errorCount} failed.`);
            }

        } catch (err) {
            console.error('Error grading:', err);
            setError('Failed to grade submissions');
        } finally {
            setGrading(false);
            setGradingProgress({ current: 0, total: 0, currentStudent: '' });
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-lg mx-auto text-center py-20">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-600/20 flex items-center justify-center">
                    <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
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

    const isExpired = exam && new Date() > exam.expiresAt;
    const pendingCount = submissions.filter(s => s.status === 'pending').length;

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <button
                        onClick={() => router.back()}
                        className="text-zinc-400 hover:text-white mb-2 flex items-center gap-2 text-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-3xl font-bold text-white">{exam?.title}</h1>
                    <p className="text-zinc-400">Manage your exam</p>
                </div>
                <div className={`px-4 py-2 rounded-full text-sm font-medium ${isExpired ? 'bg-zinc-700 text-zinc-300' : 'bg-green-600/20 text-green-400'}`}>
                    {isExpired ? 'Ended' : 'Active'}
                </div>
            </div>

            {/* Exam Code Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <p className="text-zinc-500 text-sm mb-1">EXAM CODE</p>
                        <p className="text-4xl font-mono font-bold tracking-[0.2em] text-white">{exam?.code}</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => copyToClipboard(exam?.code || '')}
                            className="px-4 py-2 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700 transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                            </svg>
                            Copy Code
                        </button>
                        <button
                            onClick={() => copyToClipboard(`${window.location.origin}/dashboard/exam/${exam?.code}`)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            Copy Link
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
                    <p className="text-zinc-500 text-sm">Duration</p>
                    <p className="text-2xl font-bold text-white">{exam?.duration.hours}h {exam?.duration.minutes}m</p>
                </div>
                <button
                    onClick={() => setShowParticipantsModal(true)}
                    className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 border border-blue-500/30 rounded-xl p-4 text-left hover:border-blue-400/50 transition-all group"
                >
                    <p className="text-blue-400 text-sm flex items-center gap-1">
                        Participants
                        <svg className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                    </p>
                    <p className="text-2xl font-bold text-white">{exam?.participants.length || 0}</p>
                    <p className="text-xs text-blue-400/60">Click to view</p>
                </button>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
                    <p className="text-zinc-500 text-sm">Submissions</p>
                    <p className="text-2xl font-bold text-white">{submissions.length}</p>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
                    <p className="text-zinc-500 text-sm">Pending Grading</p>
                    <p className="text-2xl font-bold text-amber-400">{pendingCount}</p>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-4">
                {questionPaperUrl && (
                    <a
                        href={questionPaperUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-500 transition-colors flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        View Question Paper
                    </a>
                )}

                <button
                    onClick={toggleShareResults}
                    className={`px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2 ${exam?.shareResults
                        ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                        : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                        }`}
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    {exam?.shareResults ? 'Results Shared' : 'Share Results with Students'}
                </button>

                {pendingCount > 0 && (
                    <button
                        onClick={gradeAllSubmissions}
                        disabled={grading}
                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:from-blue-500 hover:to-purple-500 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        {grading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                Grading...
                            </>
                        ) : (
                            <>
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Grade All ({pendingCount} pending)
                            </>
                        )}
                    </button>
                )}

                {/* Run Python AI Evaluation for PDF Reports */}
                <button
                    onClick={triggerPythonEvaluation}
                    disabled={pythonEvalRunning || submissions.length === 0}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-purple-500/25"
                >
                    {pythonEvalRunning ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            Running AI Evaluation...
                        </>
                    ) : pythonEvalStatus === 'success' ? (
                        <>
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Evaluation Started!
                        </>
                    ) : (
                        <>
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Generate PDF Reports
                        </>
                    )}
                </button>
            </div>

            {/* Grading Progress Indicator */}
            {grading && gradingProgress.total > 0 && (
                <div className="bg-blue-900/30 border border-blue-700/50 rounded-2xl p-6">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-10 h-10 rounded-full bg-blue-600/30 flex items-center justify-center">
                            <div className="w-6 h-6 border-3 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <div>
                            <h3 className="text-white font-semibold">Grading in Progress</h3>
                            <p className="text-blue-300 text-sm">Evaluating: {gradingProgress.currentStudent}</p>
                        </div>
                    </div>
                    <div className="w-full bg-zinc-800 rounded-full h-3">
                        <div
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${(gradingProgress.current / gradingProgress.total) * 100}%` }}
                        ></div>
                    </div>
                    <p className="text-zinc-400 text-sm mt-2 text-center">
                        {gradingProgress.current} of {gradingProgress.total} submissions graded
                    </p>
                </div>
            )}

            {/* Submissions List */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-zinc-800">
                    <h2 className="text-lg font-semibold text-white">Submissions</h2>
                </div>

                {submissions.length === 0 ? (
                    <div className="p-8 text-center text-zinc-500">
                        No submissions yet
                    </div>
                ) : (
                    <div className="divide-y divide-zinc-800">
                        {submissions.map((sub) => (
                            <div key={sub.id} className="p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium">
                                            {sub.studentName.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="text-white font-medium">{sub.studentName}</p>
                                            <p className="text-zinc-500 text-sm">
                                                Submitted {sub.submittedAt.toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {/* Score Badge */}
                                        {sub.status === 'graded' && sub.score !== undefined && (
                                            <div className="text-center px-3">
                                                <p className="text-2xl font-bold text-white">{sub.score}</p>
                                                <p className="text-zinc-500 text-xs">score</p>
                                            </div>
                                        )}

                                        {/* Status Badge */}
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${sub.status === 'graded'
                                            ? 'bg-green-600/20 text-green-400'
                                            : gradingProgress.currentStudent === sub.studentName
                                                ? 'bg-blue-600/20 text-blue-400'
                                                : 'bg-amber-600/20 text-amber-400'
                                            }`}>
                                            {sub.status === 'graded'
                                                ? 'Graded'
                                                : gradingProgress.currentStudent === sub.studentName
                                                    ? 'Grading...'
                                                    : 'Pending'
                                            }
                                        </span>

                                        {/* View Answer */}
                                        {sub.answerSheetUrl && (
                                            <a
                                                href={sub.answerSheetUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3 py-1.5 bg-zinc-700 text-white rounded-lg text-sm hover:bg-zinc-600 flex items-center gap-1"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                </svg>
                                                Answer
                                            </a>
                                        )}

                                        {/* View Results Button */}
                                        {sub.status === 'graded' && (
                                            <button
                                                onClick={async () => {
                                                    // Fetch the submission to get grading result
                                                    const subDoc = await getDocs(query(
                                                        collection(db, 'exam_submissions'),
                                                        where('examCode', '==', code.toUpperCase())
                                                    ));
                                                    const subData = subDoc.docs.find(d => d.id === sub.id)?.data();
                                                    if (subData?.gradingResult) {
                                                        setSelectedResult({ ...subData.gradingResult, studentName: sub.studentName });
                                                    }
                                                }}
                                                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-500 flex items-center gap-1"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                                </svg>
                                                Results
                                            </button>
                                        )}

                                        {/* View AI Report PDF Button */}
                                        {sub.evaluatedReportUrl && (
                                            <a
                                                href={sub.evaluatedReportUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-lg text-sm hover:from-purple-500 hover:to-purple-400 flex items-center gap-1 shadow-lg shadow-purple-500/20"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                AI Report
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Results Modal */}
            {selectedResult && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                        <div className="p-6 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-900">
                            <div>
                                <h2 className="text-xl font-bold text-white">Grading Results</h2>
                                <p className="text-zinc-400 text-sm">{selectedResult.studentName}</p>
                            </div>
                            <button
                                onClick={() => setSelectedResult(null)}
                                className="p-2 hover:bg-zinc-800 rounded-lg"
                            >
                                <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            {/* Score Summary */}
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div className="p-4 bg-zinc-800/50 rounded-xl">
                                    <p className="text-3xl font-bold text-white">{selectedResult.total_score}/{selectedResult.max_score}</p>
                                    <p className="text-zinc-500 text-sm">Score</p>
                                </div>
                                <div className="p-4 bg-zinc-800/50 rounded-xl">
                                    <p className="text-3xl font-bold text-white">{selectedResult.percentage}%</p>
                                    <p className="text-zinc-500 text-sm">Percentage</p>
                                </div>
                                <div className="p-4 bg-zinc-800/50 rounded-xl">
                                    <p className={`text-3xl font-bold ${selectedResult.grade === 'A' ? 'text-green-400' : selectedResult.grade === 'B' ? 'text-blue-400' : selectedResult.grade === 'C' ? 'text-yellow-400' : 'text-red-400'}`}>{selectedResult.grade}</p>
                                    <p className="text-zinc-500 text-sm">Grade</p>
                                </div>
                            </div>

                            {/* Overall Feedback */}
                            {selectedResult.overall_feedback && (
                                <div className="p-4 bg-blue-900/20 border border-blue-700/30 rounded-xl">
                                    <p className="text-blue-400 font-medium mb-1">Overall Feedback</p>
                                    <p className="text-zinc-300 text-sm">{selectedResult.overall_feedback}</p>
                                </div>
                            )}

                            {/* Question breakdown */}
                            {selectedResult.evaluation && selectedResult.evaluation.length > 0 && (
                                <div>
                                    <h3 className="text-white font-semibold mb-3">Question Breakdown</h3>
                                    <div className="space-y-2">
                                        {selectedResult.evaluation.slice(0, 5).map((q: any, i: number) => (
                                            <div key={i} className="flex items-center justify-between p-3 bg-zinc-800/50 rounded-lg">
                                                <div className="flex items-center gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-xs text-white">{q.question_no}</span>
                                                    <span className={`px-2 py-0.5 rounded text-xs ${q.status === 'Correct' ? 'bg-green-600/20 text-green-400' : q.status === 'Partial' ? 'bg-yellow-600/20 text-yellow-400' : 'bg-red-600/20 text-red-400'}`}>{q.status}</span>
                                                </div>
                                                <span className="text-white font-medium">{q.marks_awarded}/{q.max_marks}</span>
                                            </div>
                                        ))}
                                        {selectedResult.evaluation.length > 5 && (
                                            <p className="text-zinc-500 text-sm text-center">+{selectedResult.evaluation.length - 5} more questions</p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Participants Modal */}
            {showParticipantsModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl max-w-lg w-full max-h-[80vh] flex flex-col">
                        <div className="p-6 border-b border-zinc-700 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-white">Participants</h2>
                                <p className="text-zinc-400 text-sm">{participantsData.length} students joined</p>
                            </div>
                            <button
                                onClick={() => setShowParticipantsModal(false)}
                                className="p-2 hover:bg-zinc-700 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Search */}
                        <div className="p-4 border-b border-zinc-700">
                            <div className="relative">
                                <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search by name..."
                                    value={participantSearch}
                                    onChange={(e) => setParticipantSearch(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder:text-zinc-500 focus:border-blue-500 outline-none transition-all"
                                />
                            </div>
                        </div>

                        {/* Participants List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {participantsData.filter(p =>
                                p.name.toLowerCase().includes(participantSearch.toLowerCase())
                            ).length === 0 ? (
                                <div className="text-center py-8 text-zinc-500">
                                    {participantSearch ? 'No participants found' : 'No participants yet'}
                                </div>
                            ) : (
                                participantsData
                                    .filter(p => p.name.toLowerCase().includes(participantSearch.toLowerCase()))
                                    .map((participant) => (
                                        <div
                                            key={participant.id}
                                            className="flex items-center justify-between p-3 bg-zinc-800/50 rounded-xl"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/30 to-yellow-500/30 flex items-center justify-center text-white font-medium">
                                                    {participant.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-white font-medium">{participant.name}</p>
                                                    <p className="text-zinc-500 text-xs">{participant.id.substring(0, 12)}...</p>
                                                </div>
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${participant.hasSubmitted
                                                ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                                                : 'bg-yellow-600/20 text-yellow-400 border border-yellow-500/30'
                                                }`}>
                                                {participant.hasSubmitted ? '✓ Submitted' : 'Not Submitted'}
                                            </span>
                                        </div>
                                    ))
                            )}
                        </div>

                        {/* Summary */}
                        <div className="p-4 border-t border-zinc-700 flex gap-4 text-sm">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                <span className="text-zinc-400">Submitted: {participantsData.filter(p => p.hasSubmitted).length}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                                <span className="text-zinc-400">Pending: {participantsData.filter(p => !p.hasSubmitted).length}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
