'use client';

import { useState, useEffect } from 'react';
import { FileDropZone } from './FileDropZone';
import { useAuth } from '@/context/AuthContext';
import { ResultDisplayModeA } from '../results/ResultDisplayModeA';

export function UploadQP() {
    const [file, setFile] = useState<File | null>(null);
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
        if (!file) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('mode', 'A'); // Service A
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
                            mode: 'A',
                            filePaths: data.filePaths,
                            userId: user?.uid // Pass User ID for history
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
                console.error("Upload failed FULL DATA:", data);
                alert("Upload failed: " + (data.error || JSON.stringify(data) || "Unknown error"));
            }
        } catch (error) {
            console.error("Error uploading", error);
            alert("Error uploading file");
        } finally {
            setUploading(false);
        }
    };

    const handleGeneratePDF = async () => {
        if (!taskId) return; // Need to store taskId in state first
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
                alert("PDF Gen Failed: " + data.error);
            }
        } catch (e) {
            console.error(e);
            alert("Error generating PDF");
        } finally {
            setGeneratingPdf(false);
        }
    };

    return (
        <div className="bg-black border border-zinc-800 rounded-2xl p-6 md:p-8 max-w-2xl mx-auto space-y-8">
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm">A</span>
                    <h2 className="text-2xl font-bold text-white">Auto Answer Generator</h2>
                </div>
                <p className="text-zinc-400">Upload your Question Paper to generate detailed answers and analysis.</p>
            </div>

            <div className="space-y-6">
                <FileDropZone
                    label="Upload Question Paper (PDF/Image)"
                    onFileSelect={(f) => setFile(f)}
                />

                <button
                    onClick={handleSubmit}
                    disabled={!file || uploading}
                    className={`
                        w-full py-4 rounded-xl font-bold text-lg transition-all
                        ${!file || uploading
                            ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-900/20'
                        }
                    `}
                >
                    {uploading ? (
                        <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Analyzing...
                        </span>
                    ) : (
                        "Generate Answers"
                    )}
                </button>
            </div>

            {response && (
                <div className="p-6 bg-zinc-900 rounded-xl border border-zinc-800 space-y-4">
                    <div className="flex items-center text-green-500 gap-2 mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        <h3 className="font-bold text-xl">Analysis Complete</h3>
                    </div>

                    <ResultDisplayModeA data={response} />

                    <div className="flex gap-4">
                        <button onClick={() => { setResponse(null); setFile(null); setPdfUrl(null); }} className="text-sm text-zinc-400 hover:text-white">Start Over</button>

                        {!pdfUrl ? (
                            <button
                                onClick={handleGeneratePDF}
                                disabled={generatingPdf}
                                className="text-sm font-bold text-blue-500 hover:text-blue-400 disabled:opacity-50"
                            >
                                {generatingPdf ? "Generating PDF..." : "Download Report PDF"}
                            </button>
                        ) : (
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
