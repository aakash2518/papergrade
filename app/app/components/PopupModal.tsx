'use client';

import { useEffect } from 'react';

interface PopupModalProps {
    isOpen: boolean;
    onClose: () => void;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    buttonText?: string;
    onButtonClick?: () => void;
}

export function PopupModal({
    isOpen,
    onClose,
    type,
    title,
    message,
    buttonText = 'Got it',
    onButtonClick
}: PopupModalProps) {
    // Close on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const getStyles = () => {
        switch (type) {
            case 'success':
                return {
                    iconBg: 'bg-green-500/20',
                    iconColor: 'text-green-400',
                    buttonBg: 'bg-green-600 hover:bg-green-500',
                    icon: (
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    )
                };
            case 'error':
                return {
                    iconBg: 'bg-red-500/20',
                    iconColor: 'text-red-400',
                    buttonBg: 'bg-red-600 hover:bg-red-500',
                    icon: (
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    )
                };
            case 'warning':
                return {
                    iconBg: 'bg-amber-500/20',
                    iconColor: 'text-amber-400',
                    buttonBg: 'bg-amber-600 hover:bg-amber-500',
                    icon: (
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    )
                };
            default:
                return {
                    iconBg: 'bg-blue-500/20',
                    iconColor: 'text-blue-400',
                    buttonBg: 'bg-blue-600 hover:bg-blue-500',
                    icon: (
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    )
                };
        }
    };

    const styles = getStyles();

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-white transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="text-center space-y-6">
                    {/* Icon */}
                    <div className={`w-16 h-16 mx-auto rounded-full ${styles.iconBg} flex items-center justify-center ${styles.iconColor}`}>
                        {styles.icon}
                    </div>

                    {/* Content */}
                    <div className="space-y-2">
                        <h2 className="text-xl font-bold text-white">{title}</h2>
                        <p className="text-zinc-400">{message}</p>
                    </div>

                    {/* Button */}
                    <button
                        onClick={onButtonClick || onClose}
                        className={`w-full py-3 text-white font-medium rounded-xl transition-colors ${styles.buttonBg}`}
                    >
                        {buttonText}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Convenience components for common use cases
export function SuccessModal({
    isOpen,
    onClose,
    title,
    message,
    buttonText,
    onButtonClick
}: Omit<PopupModalProps, 'type'>) {
    return (
        <PopupModal
            isOpen={isOpen}
            onClose={onClose}
            type="success"
            title={title}
            message={message}
            buttonText={buttonText}
            onButtonClick={onButtonClick}
        />
    );
}

export function ErrorModal({
    isOpen,
    onClose,
    title,
    message,
    buttonText,
    onButtonClick
}: Omit<PopupModalProps, 'type'>) {
    return (
        <PopupModal
            isOpen={isOpen}
            onClose={onClose}
            type="error"
            title={title}
            message={message}
            buttonText={buttonText}
            onButtonClick={onButtonClick}
        />
    );
}

export function WarningModal({
    isOpen,
    onClose,
    title,
    message,
    buttonText,
    onButtonClick
}: Omit<PopupModalProps, 'type'>) {
    return (
        <PopupModal
            isOpen={isOpen}
            onClose={onClose}
            type="warning"
            title={title}
            message={message}
            buttonText={buttonText}
            onButtonClick={onButtonClick}
        />
    );
}
