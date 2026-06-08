'use client';

import { useState } from 'react';
import { FileDropZone } from './FileDropZone';
import { useAuth } from '@/context/AuthContext';

export function UploadModeD() {
    const [qpFile, setQpFile] = useState<File | null>(null);
    const [akFile, setAkFile] = useState<File | null>(null);
    const [studentFile, setStudentFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState<string>('');
    const { user } = useAuth();

    // Helper to upload a single file
    const uploadSingleFile = async (file: File, key: string, taskId: string): Promise<string> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('key', key);
        formData.append('taskId', taskId);
        formData.append('mode', 'single');
        if (user?.uid) formData.append('userId', user.uid);

        const res = await fetch('/api/upload-single', {
            method: 'POST',
            body: formData,
        });

        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || `Failed to upload ${key}`);
        }
        return data.filePath;
    };

    const handleSubmit = async () => {
        if (!qpFile || !akFile || !studentFile) return;

        setUploading(true);
        setError(null);
        setProgress('Uploading Question Paper...');

        try {
            // Generate a taskId
            const taskId = crypto.randomUUID();

            // Upload files one by one
            const qpPath = await uploadSingleFile(qpFile, 'qpFile', taskId);
            setProgress('Uploading Answer Key...');

            const akPath = await uploadSingleFile(akFile, 'akFile', taskId);
            setProgress('Uploading Student Answer Sheet...');

            const studentPath = await uploadSingleFile(studentFile, 'studentFile', taskId);
            setProgress('All files uploaded! Starting AI evaluation...');

            setUploading(false);
            setProcessing(true);

            // Trigger evaluation server
            const evalRes = await fetch('/api/evaluate-python', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    taskId,
                    filePaths: {
                        qpFile: qpPath,
                        akFile: akPath,
                        studentFile: studentPath
                    },
                    userId: user?.uid
                })
            });

            const evalData = await evalRes.json();

            if (!evalRes.ok) {
                throw new Error(evalData.error || 'Evaluation failed');
            }

            setProgress('Evaluation complete!');
            setPdfUrl(evalData.pdfUrl);

            // Auto-open PDF in new tab
            if (evalData.pdfUrl) {
                window.open(evalData.pdfUrl, '_blank');
            }

        } catch (err: any) {
            console.error('Error:', err);
            setError(err.message || 'An error occurred');
        } finally {
            setUploading(false);
            setProcessing(false);
        }
    };

    const handleReset = () => {
        setQpFile(null);
        setAkFile(null);
        setStudentFile(null);
        setPdfUrl(null);
        setError(null);
        setProgress('');
    };

    return (
        <div className="bg-black border border-zinc-800 rounded-2xl p-6 md:p-8 max-w-2xl mx-auto space-y-8">
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-sm">D</span>
                    <h2 className="text-2xl font-bold text-white">Full AI Evaluation Report</h2>
                </div>
                <p className="text-zinc-400">Upload Question Paper, Answer Key, and Student Answer Sheet. Get a detailed PDF evaluation report powered by Gemini AI.</p>
            </div>

            {/* File Upload Section */}
            {!pdfUrl && (
                <div className="space-y-6">
                    <FileDropZone
                        label="1. Upload Question Paper"
                        onFileSelect={(f) => setQpFile(f)}
                    />

                    <FileDropZone
                        label="2. Upload Answer Key"
                        onFileSelect={(f) => setAkFile(f)}
                    />

                    <FileDropZone
                        label="3. Upload Student Answer Sheet"
                        onFileSelect={(f) => setStudentFile(f)}
                    />

                    {/* Error Display */}
                    {error && (
                        <div className="p-4 bg-red-900/20 border border-red-700/30 rounded-xl text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    {/* Progress Display */}
                    {progress && (
                        <div className="p-4 bg-blue-900/20 border border-blue-700/30 rounded-xl text-blue-400 text-sm flex items-center gap-3">
                            {(uploading || processing) && (
                                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            {progress}
                        </div>
                    )}

                    <button
                        onClick={handleSubmit}
                        disabled={!qpFile || !akFile || !studentFile || uploading || processing}
                        className={`
                            w-full py-4 rounded-xl font-bold text-lg transition-all
                            ${!qpFile || !akFile || !studentFile || uploading || processing
                                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-pink-600 to-purple-600 text-white hover:from-pink-500 hover:to-purple-500 shadow-lg shadow-purple-900/30'
                            }
                        `}
                    >
                        {uploading ? "Uploading..." : processing ? "AI Evaluating..." : "Generate Detailed Report"}
                    </button>
                </div>
            )}

            {/* Success/Result Section */}
            {pdfUrl && (
                <div className="p-6 bg-zinc-900 rounded-xl border border-zinc-800 space-y-4">
                    <div className="flex items-center text-green-500 gap-2">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <h3 className="font-bold text-xl">Evaluation Complete!</h3>
                    </div>

                    <p className="text-zinc-400">Your detailed AI evaluation report is ready. The PDF contains a comprehensive breakdown of the student's answers, scores, and feedback.</p>

                    <div className="flex flex-wrap gap-4 mt-4">
                        <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-3 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-center rounded-xl font-medium hover:from-pink-500 hover:to-purple-500 transition-colors flex items-center justify-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Download PDF Report
                        </a>

                        <button
                            onClick={handleReset}
                            className="px-6 py-3 bg-zinc-800 text-white rounded-xl font-medium hover:bg-zinc-700 transition-colors"
                        >
                            Evaluate Another
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
