'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';

interface GradingResult {
    total_score: number;
    max_score: number;
    percentage: number;
    grade: string;
    summary?: {
        total_questions: number;
        attempted: number;
        correct: number;
        partial: number;
        incorrect: number;
    };
    evaluation?: Array<{
        question_no: number;
        question_text?: string;
        max_marks: number;
        marks_awarded: number;
        status: string;
        student_answer?: string;
        feedback?: string;
    }>;
    strengths?: string[];
    areas_for_improvement?: string[];
    overall_feedback?: string;
}

interface ExamResult {
    examId: string;
    examCode: string;
    examTitle: string;
    teacherName: string;
    submittedAt: Date;
    status: string;
    gradingResult?: GradingResult;
    shareResults: boolean;
    evaluatedReportUrl?: string;
}

export default function ExamResultsPage() {
    const params = useParams();
    const router = useRouter();
    const code = params.code as string;
    const { user } = useAuth();

    const [result, setResult] = useState<ExamResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchResult = async () => {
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

                // Check if results are shared
                if (!examData.shareResults) {
                    setError('Results are not yet available. Your teacher will share them soon.');
                    setLoading(false);
                    return;
                }

                // Fetch user's submission
                const subQuery = query(
                    collection(db, 'exam_submissions'),
                    where('examCode', '==', code.toUpperCase()),
                    where('studentId', '==', user.uid)
                );
                const subSnapshot = await getDocs(subQuery);

                if (subSnapshot.empty) {
                    setError('You have not submitted this exam');
                    setLoading(false);
                    return;
                }

                const subDoc = subSnapshot.docs[0];
                const subData = subDoc.data();

                setResult({
                    examId: examDoc.id,
                    examCode: examData.code,
                    examTitle: examData.title,
                    teacherName: examData.teacherName,
                    submittedAt: subData.submittedAt?.toDate() || new Date(),
                    status: subData.status,
                    gradingResult: subData.gradingResult,
                    shareResults: examData.shareResults,
                    evaluatedReportUrl: subData.evaluated_report_url || null
                });

            } catch (err) {
                console.error('Error fetching result:', err);
                setError('Failed to load results');
            } finally {
                setLoading(false);
            }
        };

        fetchResult();
    }, [code, user]);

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
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-amber-600/20 flex items-center justify-center">
                    <svg className="w-10 h-10 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-white mb-2">Results Not Available</h1>
                <p className="text-zinc-400 mb-6">{error}</p>
                <Link
                    href="/dashboard/exam/participated"
                    className="px-6 py-3 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 transition-colors inline-block"
                >
                    Back to My Exams
                </Link>
            </div>
        );
    }

    if (!result) return null;

    const grading = result.gradingResult;
    const getGradeColor = (grade: string) => {
        switch (grade) {
            case 'A': return 'text-green-400';
            case 'B': return 'text-blue-400';
            case 'C': return 'text-yellow-400';
            case 'D': return 'text-orange-400';
            case 'F': return 'text-red-400';
            default: return 'text-zinc-400';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Correct': return 'bg-green-600/20 text-green-400';
            case 'Partial': return 'bg-yellow-600/20 text-yellow-400';
            case 'Incorrect': return 'bg-red-600/20 text-red-400';
            case 'Unattempted': return 'bg-zinc-600/20 text-zinc-400';
            default: return 'bg-zinc-600/20 text-zinc-400';
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-3xl font-bold text-white mb-2">Exam Results</h1>
                <p className="text-zinc-400">{result.examTitle}</p>
                <p className="text-zinc-500 text-sm">By {result.teacherName}</p>
            </div>

            {/* Score Card */}
            {grading && (
                <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl p-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                        <div>
                            <p className="text-zinc-500 text-sm mb-1">Score</p>
                            <p className="text-4xl font-bold text-white">
                                {grading.total_score}/{grading.max_score}
                            </p>
                        </div>
                        <div>
                            <p className="text-zinc-500 text-sm mb-1">Percentage</p>
                            <p className="text-4xl font-bold text-white">{grading.percentage}%</p>
                        </div>
                        <div>
                            <p className="text-zinc-500 text-sm mb-1">Grade</p>
                            <p className={`text-4xl font-bold ${getGradeColor(grading.grade)}`}>
                                {grading.grade}
                            </p>
                        </div>
                        <div>
                            <p className="text-zinc-500 text-sm mb-1">Status</p>
                            <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-green-600/20 text-green-400">
                                Graded
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Summary */}
            {grading?.summary && (
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-white mb-4">Summary</h2>
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-4 text-center">
                        <div className="p-3 bg-zinc-800/50 rounded-xl">
                            <p className="text-zinc-500 text-xs">Questions</p>
                            <p className="text-xl font-bold text-white">{grading.summary.total_questions}</p>
                        </div>
                        <div className="p-3 bg-zinc-800/50 rounded-xl">
                            <p className="text-zinc-500 text-xs">Attempted</p>
                            <p className="text-xl font-bold text-white">{grading.summary.attempted}</p>
                        </div>
                        <div className="p-3 bg-green-900/30 rounded-xl">
                            <p className="text-green-400 text-xs">Correct</p>
                            <p className="text-xl font-bold text-green-400">{grading.summary.correct}</p>
                        </div>
                        <div className="p-3 bg-yellow-900/30 rounded-xl">
                            <p className="text-yellow-400 text-xs">Partial</p>
                            <p className="text-xl font-bold text-yellow-400">{grading.summary.partial}</p>
                        </div>
                        <div className="p-3 bg-red-900/30 rounded-xl">
                            <p className="text-red-400 text-xs">Incorrect</p>
                            <p className="text-xl font-bold text-red-400">{grading.summary.incorrect}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Question-wise Breakdown */}
            {grading?.evaluation && grading.evaluation.length > 0 && (
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-zinc-800">
                        <h2 className="text-lg font-semibold text-white">Question-wise Breakdown</h2>
                    </div>
                    <div className="divide-y divide-zinc-800">
                        {grading.evaluation.map((q, idx) => (
                            <div key={idx} className="p-4">
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium">
                                            {q.question_no}
                                        </span>
                                        <div>
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(q.status)}`}>
                                                {q.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-white font-bold">{q.marks_awarded}/{q.max_marks}</p>
                                        <p className="text-zinc-500 text-xs">marks</p>
                                    </div>
                                </div>
                                {q.question_text && (
                                    <p className="text-zinc-300 text-sm mb-2">{q.question_text}</p>
                                )}
                                {q.feedback && (
                                    <p className="text-zinc-400 text-sm italic">{q.feedback}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Strengths & Improvements */}
            <div className="grid md:grid-cols-2 gap-6">
                {grading?.strengths && grading.strengths.length > 0 && (
                    <div className="bg-green-900/20 border border-green-700/30 rounded-2xl p-6">
                        <h3 className="text-green-400 font-semibold mb-3 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Strengths
                        </h3>
                        <ul className="space-y-2">
                            {grading.strengths.map((s, i) => (
                                <li key={i} className="text-zinc-300 text-sm">• {s}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {grading?.areas_for_improvement && grading.areas_for_improvement.length > 0 && (
                    <div className="bg-amber-900/20 border border-amber-700/30 rounded-2xl p-6">
                        <h3 className="text-amber-400 font-semibold mb-3 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            Areas for Improvement
                        </h3>
                        <ul className="space-y-2">
                            {grading.areas_for_improvement.map((s, i) => (
                                <li key={i} className="text-zinc-300 text-sm">• {s}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Overall Feedback */}
            {grading?.overall_feedback && (
                <div className="bg-blue-900/20 border border-blue-700/30 rounded-2xl p-6">
                    <h3 className="text-blue-400 font-semibold mb-2">Overall Feedback</h3>
                    <p className="text-zinc-300">{grading.overall_feedback}</p>
                </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-4">
                {/* Download Detailed Evaluation Report (PDF from Python) */}
                {result.evaluatedReportUrl && (
                    <a
                        href={result.evaluatedReportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white text-center rounded-xl font-medium hover:from-purple-500 hover:to-purple-400 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Download Detailed Report
                    </a>
                )}
                <Link
                    href="/dashboard/exam/participated"
                    className="flex-1 py-3 bg-zinc-800 text-white text-center rounded-xl font-medium hover:bg-zinc-700 transition-colors"
                >
                    Back to My Exams
                </Link>
                <Link
                    href="/dashboard/exam"
                    className="flex-1 py-3 bg-blue-600 text-white text-center rounded-xl font-medium hover:bg-blue-500 transition-colors"
                >
                    Exam Center
                </Link>
            </div>
        </div>
    );
}
