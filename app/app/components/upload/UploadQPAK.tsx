'use client';

import { useState, useEffect } from 'react';
import { FileDropZone } from './FileDropZone';
import { useAuth } from '@/context/AuthContext';
import { ResultDisplayModeB } from '../results/ResultDisplayModeB';

export function UploadQPAK() {
    const [qpFile, setQpFile] = useState<File | null>(null);
    const [akFile, setAkFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [response, setResponse] = useState<any>(null);
    const [taskId, setTaskId] = useState<string | null>(null);
    const [generatingPdf, setGeneratingPdf] = useState(false);
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const { user } = useAuth();

    // Auto-generate PDF when evaluation completes
    useEffect(() => {
        if (response && taskId && !pdfUrl && !generatingPdf) {
            handleGeneratePDF();
        }
    }, [response, taskId]);

    const handleSubmit = async () => {
        if (!qpFile || !akFile) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('qpFile', qpFile);
            formData.append('akFile', akFile);
            formData.append('mode', 'B'); // Service B
            if (user?.uid) formData.append('userId', user.uid);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();
            if (res.ok) {
                setTaskId(data.taskId);
                // Upload success, now evaluate
                try {
                    const evalRes = await fetch('/api/evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            taskId: data.taskId,
                            mode: 'B',
                            filePaths: data.filePaths,
                            userId: user?.uid
                        })
                    });

                    const evalData = await evalRes.json();
                    if (evalRes.ok) {
                        setResponse(evalData.result);
                    } else {
                        alert("Evaluation failed: " + evalData.error);
                    }
                } catch (evalErr) {
                    console.error("Evaluation request failed", evalErr);
                    alert("Evaluation process failed to start.");
                }
            } else {
                console.error("Upload failed", data);
                alert("Upload failed: " + (data.error || "Unknown error"));
            }
        } catch (error) {
            console.error("Error uploading", error);
            alert("Error uploading file");
        } finally {
            setUploading(false);
        }
    };

    const handleGeneratePDF = async () => {
        if (!taskId) return;
        setGeneratingPdf(true);
        try {
            const res = await fetch('/api/generate-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ taskId, userId: user?.uid })
            });
            const data = await res.json();
            if (res.ok) {
                const url = data.downloadUrl || data.pdfPath;
                setPdfUrl(url);
                // Auto-open PDF in new tab
                if (url) {
                    window.open(url, '_blank');
                }
            } else {
                console.error("PDF Gen Failed:", data.error);
            }
        } catch (e) {
            console.error("Error generating PDF", e);
        } finally {
            setGeneratingPdf(false);
        }
    };

    return (
        <div className="bg-black border border-zinc-800 rounded-2xl p-6 md:p-8 max-w-2xl mx-auto space-y-8">
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-600 text-white font-bold text-sm">B</span>
                    <h2 className="text-2xl font-bold text-white">Full Evaluation Report</h2>
                </div>
                <p className="text-zinc-400">Compare a Question Paper with your Answer Key to get a comprehensive grading report.</p>
            </div>

            <div className="space-y-6">
                <FileDropZone
                    label="1. Upload Question Paper"
                    onFileSelect={(f) => setQpFile(f)}
                />

                <FileDropZone
                    label="2. Upload Answer Key (Student/Teacher Sheet)"
                    onFileSelect={(f) => setAkFile(f)}
                />

                <button
                    onClick={handleSubmit}
                    disabled={!qpFile || !akFile || uploading}
                    className={`
                        w-full py-4 rounded-xl font-bold text-lg transition-all
                        ${!qpFile || !akFile || uploading
                            ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                            : 'bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-900/20'
                        }
                    `}
                >
                    {uploading ? "Processing..." : "Evaluate Answers"}
                </button>
            </div>

            {response && (
                <div className="p-6 bg-zinc-900 rounded-xl border border-zinc-800 space-y-4">
                    <div className="flex items-center text-green-500 gap-2 mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        <h3 className="font-bold text-xl">Evaluation Complete</h3>
                    </div>

                    <ResultDisplayModeB data={response} />

                    <div className="flex gap-4 mt-4">
                        <button onClick={() => { setResponse(null); setQpFile(null); setAkFile(null); setPdfUrl(null); setTaskId(null); }} className="text-sm text-zinc-400 hover:text-white">Start Over</button>

                        {generatingPdf && (
                            <span className="text-sm text-blue-400 flex items-center gap-2">
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Generating PDF...
                            </span>
                        )}

                        {pdfUrl && !generatingPdf && (
                            <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-bold text-green-500 hover:text-green-400 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.5l5 5V19a2 2 0 01-2 2z" /></svg>
                                Download PDF
                            </a>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

