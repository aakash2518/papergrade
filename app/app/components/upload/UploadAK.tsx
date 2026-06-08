'use client';

import { useState, useEffect } from 'react';
import { FileDropZone } from './FileDropZone';
import { useAuth } from '@/context/AuthContext';
import { ResultDisplayModeC } from '../results/ResultDisplayModeC';

export function UploadAK() {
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
            formData.append('mode', 'C'); // Service C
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
                            mode: 'C',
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
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white font-bold text-sm">C</span>
                    <h2 className="text-2xl font-bold text-white">Report Generator</h2>
                </div>
                <p className="text-zinc-400">Analyze an Answer Sheet for missing points, strengths, and weaknesses.</p>
            </div>

            <div className="space-y-6">
                <FileDropZone
                    label="Upload Answer Key/Sheet"
                    onFileSelect={(f) => setFile(f)}
                />

                <button
                    onClick={handleSubmit}
                    disabled={!file || uploading}
                    className={`
                        w-full py-4 rounded-xl font-bold text-lg transition-all
                        ${!file || uploading
                            ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                            : 'bg-green-600 text-white hover:bg-green-500 shadow-lg shadow-green-900/20'
                        }
                    `}
                >
                    {uploading ? "Processing..." : "Generate Report"}
                </button>
            </div>

            {response && (
                <div className="p-6 bg-zinc-900 rounded-xl border border-zinc-800 space-y-4">
                    <div className="flex items-center text-green-500 gap-2 mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        <h3 className="font-bold text-xl">Report Generated</h3>
                    </div>

                    <ResultDisplayModeC data={response} />

                    <div className="flex gap-4 mt-4">
                        <button onClick={() => { setResponse(null); setFile(null); setPdfUrl(null); }} className="text-sm text-zinc-400 hover:text-white">Start Over</button>

                        {!pdfUrl ? (
                            <button
                                onClick={handleGeneratePDF}
                                disabled={generatingPdf}
                                className="text-sm font-bold text-green-500 hover:text-green-400 disabled:opacity-50"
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
