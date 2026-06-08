'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';

interface FileDropZoneProps {
    label: string;
    onFileSelect: (file: File) => void;
    accept?: Record<string, string[]>;
    maxSize?: number; // bytes
}

export function FileDropZone({
    label,
    onFileSelect,
    accept = {
        'application/pdf': ['.pdf'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/png': ['.png']
    },
    maxSize = 10 * 1024 * 1024 // 10MB default
}: FileDropZoneProps) {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles?.[0]) {
            const file = acceptedFiles[0];
            setSelectedFile(file);
            onFileSelect(file);
        }
    }, [onFileSelect]);

    const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
        onDrop,
        accept,
        maxSize,
        maxFiles: 1
    });

    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-zinc-400 mb-2">{label}</label>
            <div
                {...getRootProps()}
                className={`
                    border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
                    ${isDragActive ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900'}
                    ${selectedFile ? 'border-green-500/50 bg-green-500/5' : ''}
                `}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center justify-center space-y-3">
                    {selectedFile ? (
                        <>
                            <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center text-green-500">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-white font-medium text-sm truncate max-w-[200px]">{selectedFile.name}</p>
                                <p className="text-zinc-500 text-xs">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedFile(null);
                                }}
                                className="text-xs text-red-400 hover:text-red-300 underline"
                            >
                                Remove
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-zinc-300 font-medium text-sm">Click or drag file to upload</p>
                                <p className="text-zinc-500 text-xs mt-1">PDF, JPG, PNG (Max 10MB)</p>
                            </div>
                        </>
                    )}
                </div>
            </div>
            {fileRejections.length > 0 && (
                <p className="text-red-500 text-xs mt-2">
                    {fileRejections[0].errors[0].message}
                </p>
            )}
        </div>
    );
}
