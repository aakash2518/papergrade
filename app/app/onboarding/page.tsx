'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
    OnboardingData,
    UserType,
    ExamCategory,
    EvaluationStyle,
    UseCase,
    Timeline,
    USER_TYPE_LABELS,
    EXAM_CATEGORY_LABELS,
    EVALUATION_STYLE_LABELS,
    USE_CASE_LABELS,
    TIMELINE_LABELS,
} from '@/lib/types/onboarding';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

// Icons for user types
const USER_TYPE_ICONS: Record<UserType, string> = {
    student_class_10: '📚',
    student_class_12: '🎓',
    college_ug: '�️',
    college_pg: '📖',
    competitive_exam: '🏆',
};

// Icons for exam categories
const EXAM_CATEGORY_ICONS: Record<ExamCategory, string> = {
    school: '📚',
    undergraduate: '🏛️',
    postgraduate: '📖',
    competitive: '🎯',
    language: '🗣️',
    certification: '📜',
    unknown: '❓',
};

// Icons for evaluation styles
const EVALUATION_STYLE_ICONS: Record<EvaluationStyle, string> = {
    strict: '📊',
    balanced: '⚖️',
    lenient: '💡',
};

// Icons for timeline
const TIMELINE_ICONS: Record<Timeline, string> = {
    less_than_1_month: '🚀',
    '1_to_3_months': '📅',
    '3_to_6_months': '🗓️',
    just_exploring: '🔍',
};

// Step icons
const STEP_ICONS = ['👋', '📝', '🏷️', '🎯', '⚡', '🎖️', '⏰', '✅'];
const STEP_TITLES = [
    'What describes you best?',
    'Your Exam',
    'Exam Category',
    'Your Goals',
    'Evaluation Style',
    'Target Score',
    'Timeline'
];

export default function OnboardingPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user, loading } = useAuth();
    const [currentStep, setCurrentStep] = useState(1);
    const [isClassifying, setIsClassifying] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Autocomplete state
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    // Step 1: Expanded category state
    const [expandedCategory, setExpandedCategory] = useState<'student' | 'college' | null>(null);

    // Get user's first name for personalization (try displayName, then email prefix, then fallback)
    const getUserName = () => {
        if (user?.displayName) {
            return user.displayName.split(' ')[0];
        }
        if (user?.email) {
            // Extract name from email (e.g., "john.doe@gmail.com" -> "John")
            const emailName = user.email.split('@')[0].split('.')[0];
            return emailName.charAt(0).toUpperCase() + emailName.slice(1);
        }
        return 'there';
    };
    const userName = getUserName();

    // Personalized step titles
    const getStepTitle = (step: number) => {
        switch (step) {
            case 1: return `${userName}, What describes you best?`;
            case 2: return `${userName}, What exam(s) are you preparing for?`;
            case 3: return `${userName}, How do you decide to use papergrade`;
            case 4: return 'Evaluation Style';
            case 5: return `${userName}, What are your goals?`;
            case 6: return 'How long do you have to achieve your goals?';
            case 7: return `${userName}, Is this correct?`;
            default: return '';
        }
    };

    // Reusable profile icon component
    const ProfileIcon = () => (
        user?.photoURL ? (
            <img
                src={user.photoURL}
                alt="Profile"
                className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-blue-500/50 shadow-lg shadow-blue-500/20"
            />
        ) : (
            <div className="w-20 h-20 rounded-full mx-auto mb-4 bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-3xl font-bold text-white shadow-lg">
                {userName.charAt(0).toUpperCase()}
            </div>
        )
    );

    const [formData, setFormData] = useState<Partial<OnboardingData>>({
        user_type: undefined,
        exam_board: undefined,
        exam_name: '',
        exam_category: undefined,
        evaluation_style: undefined,
        use_cases: [],
        goal: '',
        timeline: undefined,
    });

    const totalSteps = 7;

    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
        }
    }, [user, loading, router]);

    const handleNext = async () => {
        // Clear suggestions when navigating
        setShowSuggestions(false);
        setSuggestions([]);

        if (currentStep === 2 && formData.exam_name) {
            await classifyExam();
        }
        if (currentStep < totalSteps) {
            setCurrentStep(prev => prev + 1);
        } else {
            await saveOnboarding();
        }
    };

    const handleBack = () => {
        setShowSuggestions(false);
        setSuggestions([]);
        if (currentStep > 1) setCurrentStep(prev => prev - 1);
    };

    const handleSkip = () => {
        if (currentStep < totalSteps) {
            setCurrentStep(prev => prev + 1);
        } else {
            saveOnboarding();
        }
    };

    // Autocomplete functions
    const fetchSuggestions = async (query: string) => {
        if (query.trim().length < 2) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        setIsLoadingSuggestions(true);
        try {
            const response = await fetch('/api/autocomplete-exam', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query }),
            });
            if (response.ok) {
                const data = await response.json();
                setSuggestions(data.suggestions || []);
                setShowSuggestions(data.suggestions?.length > 0);
            }
        } catch (error) {
            console.error('Failed to fetch suggestions:', error);
        } finally {
            setIsLoadingSuggestions(false);
        }
    };

    const handleExamInputChange = (value: string) => {
        setFormData(prev => ({ ...prev, exam_name: value }));

        // Debounce API call
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }
        debounceRef.current = setTimeout(() => {
            fetchSuggestions(value);
        }, 300);
    };

    const selectSuggestion = (suggestion: string) => {
        const currentValue = formData.exam_name || '';
        // If there's already content, append with comma
        const newValue = currentValue.trim()
            ? `${currentValue.trim()}, ${suggestion}`
            : suggestion;
        setFormData(prev => ({ ...prev, exam_name: newValue }));
        setShowSuggestions(false);
        setSuggestions([]);
    };

    const classifyExam = async () => {
        if (!formData.exam_name) return;
        setIsClassifying(true);
        try {
            const response = await fetch('/api/classify-exam', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ examName: formData.exam_name }),
            });
            if (response.ok) {
                const classification = await response.json();
                setFormData(prev => ({
                    ...prev,
                    exam_category: classification.exam_category as ExamCategory,
                }));
            }
        } catch (error) {
            console.error('Failed to classify exam:', error);
        } finally {
            setIsClassifying(false);
        }
    };

    const saveOnboarding = async () => {
        if (!user) return;
        setIsSaving(true);
        try {
            // Save onboarding data with user details
            await setDoc(doc(db, 'users', user.uid, 'profile', 'onboarding'), {
                // Onboarding responses
                user_type: formData.user_type,
                exam_board: formData.exam_board || null, // Only for school students
                exam_name: formData.exam_name,
                exam_category: formData.exam_category,
                evaluation_style: formData.evaluation_style,
                use_cases: formData.use_cases || [],
                goal: formData.goal || '',
                timeline: formData.timeline,

                // User details for easy fetching
                user: {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL,
                },

                // Metadata
                completed_at: serverTimestamp(),
                onboarding_version: '1.0',
            });

            // Check for redirect parameter
            const redirectTo = searchParams.get('redirect');
            if (redirectTo === 'papergrade') {
                router.push('/dashboard/papergrade');
            } else {
                router.push('/dashboard');
            }
        } catch (error) {
            console.error('Failed to save onboarding:', error);
            router.push('/dashboard');
        } finally {
            setIsSaving(false);
        }
    };
    const isStepValid = () => {
        switch (currentStep) {
            case 1: return !!formData.user_type;
            case 2: return !!formData.exam_name && formData.exam_name.trim().length > 0;
            case 3: return formData.use_cases && formData.use_cases.length > 0;
            case 4: return !!formData.evaluation_style;
            case 5: return true;
            case 6: return true;
            case 7: return true; // Summary step - always valid
            default: return false;
        }
    };

    const isOptionalStep = currentStep === 5 || currentStep === 6;
    const isSummaryStep = currentStep === 7;

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black flex items-center justify-center">
                <div className="text-center space-y-4">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-zinc-400">Loading your experience...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black text-white flex flex-col overflow-hidden">
            {/* Animated Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>

            {/* AI System Pop-out Panel - Right Side */}
            {(currentStep === 2 || currentStep === 5) && (
                <div className="hidden lg:block fixed right-4 top-1/2 -translate-y-1/2 z-20 animate-in slide-in-from-right-10 duration-500">
                    <div className="w-72 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800 border border-zinc-700 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
                        {/* Panel Header */}
                        <div className={`p-4 border-b border-zinc-700 ${currentStep === 2 ? 'bg-gradient-to-r from-blue-900/50 to-purple-900/50' : 'bg-gradient-to-r from-purple-900/50 to-pink-900/50'}`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${currentStep === 2 ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-gradient-to-br from-purple-500 to-pink-600'}`}>
                                        <span className="text-xl">{currentStep === 2 ? '🤖' : '🎯'}</span>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-sm">
                                            Artificial Intelligence
                                        </h3>
                                        <p className="text-xs text-zinc-400">
                                            Response System
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Status */}
                        <div className="p-4 border-b border-zinc-800">
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-zinc-500">System Status</span>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                                    <span className="text-xs text-green-400 font-medium">Online</span>
                                </div>
                            </div>
                        </div>

                        {/* Content - Video Reference */}
                        <div className="p-4">
                            {currentStep === 2 ? (
                                <>
                                    {isLoadingSuggestions || isClassifying ? (
                                        <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                                            <div className="flex items-center justify-center gap-2">
                                                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                                <span className="text-xs text-blue-400">Processing...</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Video Reference - Autoplay */}
                                            <div className="space-y-2">
                                                <p className="text-xs text-zinc-400 text-center"></p>
                                                <div className="rounded-lg overflow-hidden border border-blue-500/30" style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.250%' }}>
                                                    <iframe
                                                        allow="fullscreen;autoplay"
                                                        allowFullScreen
                                                        src="https://streamable.com/e/jj3chv?autoplay=1"
                                                        style={{ border: 'none', width: '100%', height: '100%', position: 'absolute', left: 0, top: 0, overflow: 'hidden' }}
                                                    ></iframe>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </>
                            ) : (
                                <>
                                    {/* Video Reference - Always Autoplay for Step 6 */}
                                    <div className="space-y-2">
                                        <div className="rounded-lg overflow-hidden border border-purple-500/30" style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.250%' }}>
                                            <iframe
                                                allow="fullscreen;autoplay"
                                                allowFullScreen
                                                src="https://streamable.com/e/jj3chv?autoplay=1"
                                                style={{ border: 'none', width: '100%', height: '100%', position: 'absolute', left: 0, top: 0, overflow: 'hidden' }}
                                            ></iframe>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-3 bg-zinc-900/50 border-t border-zinc-800">
                            <p className="text-[10px] text-zinc-500 text-center">
                                Enabled by ParikshYantra
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Header with Progress */}
            <div className="relative z-10 p-6 border-b border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <span className="text-3xl">{STEP_ICONS[currentStep - 1]}</span>
                            <div>
                                <h1 className="text-xl font-bold bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                                    PaperGrade Setup
                                </h1>
                                <p className="text-sm text-zinc-500">Step {currentStep} of {totalSteps}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="text-2xl font-bold text-blue-500">{Math.round((currentStep / totalSteps) * 100)}%</span>
                        </div>
                    </div>

                    {/* Step Indicators */}
                    <div className="flex items-center gap-2">
                        {Array.from({ length: totalSteps }, (_, i) => (
                            <div
                                key={i}
                                className={`flex-1 h-2 rounded-full transition-all duration-500 ${i < currentStep
                                    ? 'bg-gradient-to-r from-blue-600 to-blue-400'
                                    : 'bg-zinc-800'
                                    }`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="relative z-10 flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-2xl">
                    {/* Step 1: User Type */}
                    {currentStep === 1 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(1)}
                                </h2>
                                <p className="text-zinc-400 text-lg">This helps us personalize your experience</p>
                            </div>
                            <div className="space-y-4">
                                {/* Student Option */}
                                <div className="space-y-3">
                                    <button
                                        onClick={() => setExpandedCategory(expandedCategory === 'student' ? null : 'student')}
                                        className={`w-full p-5 rounded-2xl text-left transition-all duration-300 border-2 group hover:scale-[1.01] flex items-center justify-between ${formData.user_type?.startsWith('student_')
                                            ? 'border-blue-500 bg-gradient-to-br from-blue-600/20 to-purple-600/10 shadow-lg shadow-blue-500/20'
                                            : expandedCategory === 'student'
                                                ? 'border-blue-500/50 bg-zinc-900/80'
                                                : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600 hover:bg-zinc-800/50'
                                            }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className="text-3xl group-hover:scale-110 transition-transform">🎒</span>
                                            <span className="font-medium text-lg">I'm currently in School</span>
                                        </div>
                                        <svg className={`w-5 h-5 transition-transform ${expandedCategory === 'student' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>
                                    {expandedCategory === 'student' && (
                                        <div className="grid grid-cols-2 gap-3 pl-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                            <button
                                                onClick={() => setFormData(prev => ({ ...prev, user_type: 'student_class_10' }))}
                                                title="I'm a Class 10th student"
                                                className={`p-4 rounded-xl text-center transition-all duration-300 border-2 hover:scale-[1.02] ${formData.user_type === 'student_class_10'
                                                    ? 'border-blue-500 bg-blue-600/20 shadow-lg shadow-blue-500/20'
                                                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500'
                                                    }`}
                                            >
                                                <span className="text-2xl mb-1 block">📚</span>
                                                <span className="font-medium block">Class 10</span>
                                                <span className="text-xs text-zinc-400 block mt-1">(I'm a Class 10th student)</span>
                                            </button>
                                            <button
                                                onClick={() => setFormData(prev => ({ ...prev, user_type: 'student_class_12' }))}
                                                title="I'm a Class 12th student"
                                                className={`p-4 rounded-xl text-center transition-all duration-300 border-2 hover:scale-[1.02] ${formData.user_type === 'student_class_12'
                                                    ? 'border-blue-500 bg-blue-600/20 shadow-lg shadow-blue-500/20'
                                                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500'
                                                    }`}
                                            >
                                                <span className="text-2xl mb-1 block">🎓</span>
                                                <span className="font-medium block">Class 12</span>
                                                <span className="text-xs text-zinc-400 block mt-1">(I'm a Class 12th student)</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* College Option */}
                                <div className="space-y-3">
                                    <button
                                        onClick={() => setExpandedCategory(expandedCategory === 'college' ? null : 'college')}
                                        className={`w-full p-5 rounded-2xl text-left transition-all duration-300 border-2 group hover:scale-[1.01] flex items-center justify-between ${formData.user_type?.startsWith('college_')
                                            ? 'border-purple-500 bg-gradient-to-br from-purple-600/20 to-pink-600/10 shadow-lg shadow-purple-500/20'
                                            : expandedCategory === 'college'
                                                ? 'border-purple-500/50 bg-zinc-900/80'
                                                : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600 hover:bg-zinc-800/50'
                                            }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className="text-3xl group-hover:scale-110 transition-transform">🏛️</span>
                                            <span className="font-medium text-lg">I'm currently in College</span>
                                        </div>
                                        <svg className={`w-5 h-5 transition-transform ${expandedCategory === 'college' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>
                                    {expandedCategory === 'college' && (
                                        <div className="grid grid-cols-2 gap-3 pl-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                            <button
                                                onClick={() => setFormData(prev => ({ ...prev, user_type: 'college_ug' }))}
                                                title="I'm a college student pursuing a UG degree"
                                                className={`p-4 rounded-xl text-center transition-all duration-300 border-2 hover:scale-[1.02] ${formData.user_type === 'college_ug'
                                                    ? 'border-purple-500 bg-purple-600/20 shadow-lg shadow-purple-500/20'
                                                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500'
                                                    }`}
                                            >
                                                <span className="text-2xl mb-1 block">🏛️</span>
                                                <span className="font-medium block">Undergraduate (UG)</span>
                                                <span className="text-xs text-zinc-400 block mt-1">(I'm a college student pursuing a UG degree)</span>
                                            </button>
                                            <button
                                                onClick={() => setFormData(prev => ({ ...prev, user_type: 'college_pg' }))}
                                                title="I'm a college student pursuing a PG degree"
                                                className={`p-4 rounded-xl text-center transition-all duration-300 border-2 hover:scale-[1.02] ${formData.user_type === 'college_pg'
                                                    ? 'border-purple-500 bg-purple-600/20 shadow-lg shadow-purple-500/20'
                                                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500'
                                                    }`}
                                            >
                                                <span className="text-2xl mb-1 block">📖</span>
                                                <span className="font-medium block">Postgraduate (PG)</span>
                                                <span className="text-xs text-zinc-400 block mt-1">(I'm a college student pursuing a PG degree)</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Competitive Exams Option */}
                                <button
                                    onClick={() => {
                                        setExpandedCategory(null);
                                        setFormData(prev => ({ ...prev, user_type: 'competitive_exam' }));
                                    }}
                                    className={`w-full p-5 rounded-2xl text-left transition-all duration-300 border-2 group hover:scale-[1.01] flex items-center gap-4 ${formData.user_type === 'competitive_exam'
                                        ? 'border-amber-500 bg-gradient-to-br from-amber-600/20 to-orange-600/10 shadow-lg shadow-amber-500/20'
                                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600 hover:bg-zinc-800/50'
                                        }`}
                                >
                                    <span className="text-3xl group-hover:scale-110 transition-transform">🏆</span>
                                    <span className="font-medium text-lg">I'm preparing for Competitive Exams</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Exam Name */}
                    {currentStep === 2 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(2)}
                                </h2>
                                <p className="text-zinc-400">Type your exam or pick from popular choices below</p>
                            </div>

                            <div className="relative">
                                {/* Animated gradient border wrapper */}
                                <div className={`relative rounded-xl p-[2px] transition-all duration-500 ${formData.exam_name && formData.exam_name.length > 0
                                    ? 'bg-gradient-to-r from-purple-500 via-blue-500 via-cyan-400 via-green-400 to-pink-500 bg-[length:200%_100%] animate-[gradient-x_3s_ease_infinite]'
                                    : 'bg-zinc-800'
                                    }`}>
                                    <input
                                        type="text"
                                        value={formData.exam_name || ''}
                                        onChange={(e) => handleExamInputChange(e.target.value)}
                                        onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                        placeholder="Type exam name..."
                                        className="w-full p-4 rounded-[10px] bg-zinc-900 text-white text-lg placeholder-zinc-500 focus:outline-none transition-all"
                                    />
                                </div>

                                {/* Rainbow glow effect when typing */}
                                {formData.exam_name && formData.exam_name.length > 0 && (
                                    <div className="absolute inset-0 -z-10 rounded-xl blur-xl opacity-50 bg-gradient-to-r from-purple-500 via-blue-500 via-cyan-400 via-green-400 to-pink-500 bg-[length:200%_100%] animate-[gradient-x_3s_ease_infinite]"></div>
                                )}

                                {/* Loading indicator */}
                                {isLoadingSuggestions && (
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                )}

                                {/* Suggestions Dropdown */}
                                {showSuggestions && suggestions.length > 0 && (
                                    <div className="absolute left-0 right-0 top-full mt-2 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="p-2 border-b border-zinc-800 flex items-center gap-2">
                                            <span className="text-xs text-blue-400">🤖 AI Suggestion</span>
                                            <span className="text-[10px] text-zinc-500">Click to add</span>
                                        </div>
                                        {suggestions.map((suggestion, index) => (
                                            <button
                                                key={index}
                                                onClick={() => selectSuggestion(suggestion)}
                                                className="w-full px-4 py-3 text-left text-white hover:bg-blue-600/20 transition-colors flex items-center gap-3 border-b border-zinc-800/50 last:border-b-0"
                                            >
                                                <span className="text-blue-400">+</span>
                                                <span>{suggestion}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Popular Exams */}
                            <div className="space-y-4">
                                <p className="text-xs text-zinc-500 text-center">Or select from popular exams:</p>

                                {/* Engineering & Medical */}
                                <div className="space-y-2">
                                    <p className="text-xs text-zinc-600 uppercase tracking-wide">Engineering & Medical</p>
                                    <div className="flex flex-wrap gap-2">
                                        {['JEE Main', 'JEE Advanced', 'NEET', 'BITSAT', 'VITEEE'].map((exam) => (
                                            <button
                                                key={exam}
                                                onClick={() => selectSuggestion(exam)}
                                                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${formData.exam_name === exam
                                                    ? 'bg-blue-600/30 border-blue-500 text-blue-400'
                                                    : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-blue-600/20 hover:border-blue-500/50 hover:text-blue-400'
                                                    }`}
                                            >
                                                {exam}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Board Exams */}
                                <div className="space-y-2">
                                    <p className="text-xs text-zinc-600 uppercase tracking-wide">Board Exams</p>
                                    <div className="flex flex-wrap gap-2">
                                        {['CBSE Class 10', 'CBSE Class 12', 'ICSE', 'ISC', 'State Board'].map((exam) => (
                                            <button
                                                key={exam}
                                                onClick={() => selectSuggestion(exam)}
                                                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${formData.exam_name === exam
                                                    ? 'bg-blue-600/30 border-blue-500 text-blue-400'
                                                    : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-blue-600/20 hover:border-blue-500/50 hover:text-blue-400'
                                                    }`}
                                            >
                                                {exam}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Competitive & Abroad */}
                                <div className="space-y-2">
                                    <p className="text-xs text-zinc-600 uppercase tracking-wide">Competitive & Study Abroad</p>
                                    <div className="flex flex-wrap gap-2">
                                        {['UPSC', 'CAT', 'GATE', 'GRE', 'GMAT', 'IELTS', 'TOEFL', 'SAT'].map((exam) => (
                                            <button
                                                key={exam}
                                                onClick={() => selectSuggestion(exam)}
                                                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${formData.exam_name === exam
                                                    ? 'bg-blue-600/30 border-blue-500 text-blue-400'
                                                    : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-blue-600/20 hover:border-blue-500/50 hover:text-blue-400'
                                                    }`}
                                            >
                                                {exam}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Choose Your Path */}
                    {currentStep === 3 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(3)}
                                </h2>
                                <p className="text-zinc-400 text-lg">Choose what you'd like to use</p>
                            </div>

                            {/* Two Boxes Side by Side */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Left Box - ParikshYantra */}
                                <button
                                    onClick={() => {
                                        setFormData(prev => ({
                                            ...prev,
                                            use_cases: prev.use_cases?.includes('parikshyantra')
                                                ? prev.use_cases.filter(u => u !== 'parikshyantra')
                                                : [...(prev.use_cases || []), 'parikshyantra']
                                        }));
                                    }}
                                    className={`group relative p-8 rounded-3xl text-left transition-all duration-500 border-2 hover:scale-[1.02] overflow-hidden ${formData.use_cases?.includes('parikshyantra')
                                        ? 'border-amber-400 bg-gradient-to-br from-amber-900/30 via-orange-900/20 to-yellow-900/30'
                                        : 'border-zinc-700 bg-zinc-900/50 hover:border-amber-500/50'
                                        }`}
                                >
                                    {/* Glowing Light Effect */}
                                    <div className="absolute inset-0 opacity-50">
                                        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full blur-3xl transition-all duration-500 ${formData.use_cases?.includes('parikshyantra')
                                            ? 'bg-amber-500/60 scale-150'
                                            : 'bg-amber-500/20 group-hover:bg-amber-500/40 group-hover:scale-125'
                                            }`}></div>
                                    </div>

                                    <div className="relative z-10 space-y-4">
                                        {/* Title with glow effect */}
                                        <h3 className={`text-2xl font-bold transition-all duration-500 ${formData.use_cases?.includes('parikshyantra')
                                            ? 'text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]'
                                            : 'text-amber-400/80 group-hover:text-amber-300 group-hover:drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]'
                                            }`}>
                                            ParikshYantra
                                        </h3>

                                        {/* Description */}
                                        <p className="text-zinc-300 text-sm leading-relaxed">
                                            Evaluation of handwritten answer sheets, get <span className="text-amber-400 font-medium">instant grading</span>, and detect plagiarism between students
                                        </p>

                                        {/* Footer */}
                                        <p className="text-xs text-amber-500/70 pt-2 font-medium">Enabled by ParikshYantra</p>
                                    </div>

                                    {/* Selection indicator */}
                                    {formData.use_cases?.includes('parikshyantra') && (
                                        <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center">
                                            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    )}
                                </button>

                                {/* Right Box - Papergrade */}
                                <button
                                    onClick={() => {
                                        setFormData(prev => ({
                                            ...prev,
                                            use_cases: prev.use_cases?.includes('papergrade')
                                                ? prev.use_cases.filter(u => u !== 'papergrade')
                                                : [...(prev.use_cases || []), 'papergrade']
                                        }));
                                    }}
                                    className={`group relative p-8 rounded-3xl text-left transition-all duration-500 border-2 hover:scale-[1.02] overflow-hidden ${formData.use_cases?.includes('papergrade')
                                        ? 'border-cyan-400 bg-gradient-to-br from-cyan-900/30 via-blue-900/20 to-purple-900/30'
                                        : 'border-zinc-700 bg-zinc-900/50 hover:border-cyan-500/50'
                                        }`}
                                >
                                    {/* Neon Glow Effect */}
                                    <div className="absolute inset-0 opacity-50">
                                        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full blur-3xl transition-all duration-500 ${formData.use_cases?.includes('papergrade')
                                            ? 'bg-cyan-500/60 scale-150'
                                            : 'bg-cyan-500/20 group-hover:bg-cyan-500/40 group-hover:scale-125'
                                            }`}></div>
                                    </div>

                                    <div className="relative z-10 space-y-4">
                                        {/* Title with neon effect */}
                                        <h3 className={`text-2xl font-bold transition-all duration-500 ${formData.use_cases?.includes('papergrade')
                                            ? 'text-cyan-300 drop-shadow-[0_0_20px_rgba(34,211,238,0.8)]'
                                            : 'text-cyan-400/80 group-hover:text-cyan-300 group-hover:drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]'
                                            }`}>
                                            Papergrade
                                        </h3>

                                        {/* Description */}
                                        <p className="text-zinc-300 text-sm leading-relaxed">
                                            AI-based solution to <span className="text-cyan-400 font-medium">prepare and assist</span> you, improve exam scores, prepare mock tests, identify weak topics, etc.
                                        </p>

                                        {/* Footer */}
                                        <p className="text-xs text-cyan-500/70 pt-2 font-medium">Powered by Papergrade</p>
                                    </div>

                                    {/* Selection indicator */}
                                    {formData.use_cases?.includes('papergrade') && (
                                        <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center">
                                            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    )}
                                </button>
                            </div>

                            {/* Hint */}
                            <p className="text-center text-xs text-zinc-500">You can select both options</p>
                        </div>
                    )}

                    {/* Step 4: Evaluation Style */}
                    {currentStep === 4 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(4)}
                                </h2>
                                <p className="text-zinc-400 text-lg">How should we grade your work?</p>
                            </div>
                            <div className="grid gap-4">
                                {(Object.keys(EVALUATION_STYLE_LABELS) as EvaluationStyle[]).map((style) => (
                                    <button
                                        key={style}
                                        onClick={() => setFormData(prev => ({ ...prev, evaluation_style: style }))}
                                        className={`p-6 rounded-2xl text-left transition-all duration-300 border-2 flex items-center gap-5 hover:scale-[1.01] ${formData.evaluation_style === style
                                            ? 'border-blue-500 bg-gradient-to-r from-blue-600/20 to-purple-600/10 shadow-lg shadow-blue-500/20'
                                            : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'
                                            }`}
                                    >
                                        <span className="text-4xl">{EVALUATION_STYLE_ICONS[style]}</span>
                                        <div>
                                            <div className="font-bold text-lg">{EVALUATION_STYLE_LABELS[style].title}</div>
                                            <div className="text-zinc-400">{EVALUATION_STYLE_LABELS[style].description}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 5: Goal */}
                    {currentStep === 5 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-white via-purple-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(5)}
                                </h2>
                                <p className="text-zinc-400">Optional - Our AI will help track your progress</p>
                            </div>

                            {/* Animated gradient border wrapper */}
                            <div className="relative">
                                <div className={`relative rounded-2xl p-[2px] transition-all duration-500 ${formData.goal && formData.goal.length > 0
                                    ? 'bg-gradient-to-r from-purple-500 via-blue-500 via-cyan-400 via-green-400 to-pink-500 bg-[length:200%_100%] animate-[gradient-x_3s_ease_infinite]'
                                    : 'bg-zinc-800'
                                    }`}>
                                    <textarea
                                        value={formData.goal || ''}
                                        onChange={(e) => setFormData(prev => ({ ...prev, goal: e.target.value }))}
                                        placeholder="Example: Score 95%+ in JEE Main, Get Band 7.5 in IELTS, Clear UPSC Prelims on first attempt..."
                                        rows={3}
                                        className="w-full p-5 rounded-[14px] bg-zinc-900 text-white text-lg placeholder-zinc-500 focus:outline-none transition-all resize-none"
                                    />
                                </div>

                                {/* Rainbow glow effect when typing */}
                                {formData.goal && formData.goal.length > 0 && (
                                    <div className="absolute inset-0 -z-10 rounded-2xl blur-xl opacity-50 bg-gradient-to-r from-purple-500 via-blue-500 via-cyan-400 via-green-400 to-pink-500 bg-[length:200%_100%] animate-[gradient-x_3s_ease_infinite]"></div>
                                )}
                            </div>

                            {/* Quick select common goals */}
                            <div className="space-y-3">
                                <p className="text-xs text-zinc-500 text-center">Quick select common goals:</p>
                                <div className="flex flex-wrap justify-center gap-2">
                                    {['90%+ Score', 'Top 1%', 'AIR under 1000', 'Band 7+', 'Clear on First Attempt', 'Improve Weak Areas'].map((example) => (
                                        <button
                                            key={example}
                                            onClick={() => setFormData(prev => ({
                                                ...prev,
                                                goal: prev.goal ? `${prev.goal}, ${example}` : example
                                            }))}
                                            className={`px-3 py-1.5 rounded-full text-sm border transition-all ${formData.goal?.includes(example)
                                                ? 'bg-purple-600/30 border-purple-500 text-purple-400'
                                                : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-purple-600/20 hover:border-purple-500/50 hover:text-purple-400'
                                                }`}
                                        >
                                            {example}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 6: Timeline */}
                    {currentStep === 6 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(6)}
                                </h2>
                                <p className="text-zinc-400 text-lg">Optional - when is your exam?</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                {(Object.keys(TIMELINE_LABELS) as Timeline[]).map((timeline) => (
                                    <button
                                        key={timeline}
                                        onClick={() => setFormData(prev => ({ ...prev, timeline }))}
                                        className={`p-5 rounded-2xl text-center transition-all duration-300 border-2 hover:scale-[1.02] ${formData.timeline === timeline
                                            ? 'border-blue-500 bg-gradient-to-br from-blue-600/20 to-purple-600/10 shadow-lg shadow-blue-500/20'
                                            : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'
                                            }`}
                                    >
                                        <span className="text-3xl mb-2 block">{TIMELINE_ICONS[timeline]}</span>
                                        <span className="font-medium">{TIMELINE_LABELS[timeline]}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 7: Summary/Review */}
                    {currentStep === 7 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-5 duration-500">
                            <div className="text-center space-y-4">
                                <ProfileIcon />
                                <h2 className="text-3xl font-bold bg-gradient-to-r from-white via-green-100 to-white bg-clip-text text-transparent">
                                    {getStepTitle(7)}
                                </h2>
                                <p className="text-zinc-400">Review your selections before we personalize your experience</p>
                            </div>

                            {/* Modern Flowchart Summary */}
                            <div className="relative max-w-md mx-auto">
                                {/* Connecting Line */}
                                <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-gradient-to-b from-blue-500 via-purple-500 to-green-500"></div>

                                {/* Step Items */}
                                <div className="space-y-4">
                                    {/* User Type */}
                                    <div className="flex items-start gap-4 relative">
                                        <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-xl z-10 shadow-lg shadow-blue-500/30">
                                            🎓
                                        </div>
                                        <div className="flex-1 p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl">
                                            <p className="text-xs text-zinc-500 mb-1">You are</p>
                                            <p className="font-medium text-white">{USER_TYPE_LABELS[formData.user_type!] || 'Not selected'}</p>
                                        </div>
                                    </div>

                                    {/* Exam */}
                                    <div className="flex items-start gap-4 relative">
                                        <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-xl z-10 shadow-lg shadow-purple-500/30">
                                            📝
                                        </div>
                                        <div className="flex-1 p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl">
                                            <p className="text-xs text-zinc-500 mb-1">Preparing for</p>
                                            <p className="font-medium text-white">{formData.exam_name || 'Not specified'}</p>
                                            {formData.exam_category && (
                                                <span className="inline-block mt-2 px-2 py-0.5 text-xs bg-purple-500/20 text-purple-400 rounded-full">
                                                    {EXAM_CATEGORY_LABELS[formData.exam_category]}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Use Cases */}
                                    <div className="flex items-start gap-4 relative">
                                        <div className="w-12 h-12 rounded-full bg-pink-600 flex items-center justify-center text-xl z-10 shadow-lg shadow-pink-500/30">
                                            🎯
                                        </div>
                                        <div className="flex-1 p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl">
                                            <p className="text-xs text-zinc-500 mb-1">Using PaperGrade for</p>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {formData.use_cases?.map((useCase) => (
                                                    <span key={useCase} className="text-xs px-2 py-1 bg-pink-500/20 text-pink-400 rounded-full">
                                                        {USE_CASE_LABELS[useCase]?.title?.split('→')[0]?.trim() || useCase}
                                                    </span>
                                                )) || <span className="text-zinc-500">Not selected</span>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Evaluation Style */}
                                    <div className="flex items-start gap-4 relative">
                                        <div className="w-12 h-12 rounded-full bg-amber-600 flex items-center justify-center text-xl z-10 shadow-lg shadow-amber-500/30">
                                            ⚡
                                        </div>
                                        <div className="flex-1 p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl">
                                            <p className="text-xs text-zinc-500 mb-1">Evaluation preference</p>
                                            <p className="font-medium text-white">
                                                {formData.evaluation_style ? EVALUATION_STYLE_LABELS[formData.evaluation_style].title : 'Not selected'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Goals & Timeline */}
                                    <div className="flex items-start gap-4 relative">
                                        <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-xl z-10 shadow-lg shadow-green-500/30">
                                            ✅
                                        </div>
                                        <div className="flex-1 p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl">
                                            <p className="text-xs text-zinc-500 mb-1">Target</p>
                                            <p className="font-medium text-white">{formData.goal || 'No specific goal'}</p>
                                            {formData.timeline && (
                                                <span className="inline-block mt-2 px-2 py-0.5 text-xs bg-green-500/20 text-green-400 rounded-full">
                                                    📅 {TIMELINE_LABELS[formData.timeline]}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Confirmation Message */}
                            <div className="text-center pt-4">
                                <p className="text-zinc-400 text-sm">
                                    Click <span className="text-green-400 font-medium">"Confirm & Start"</span> to save your preferences
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="relative z-10 p-6 border-t border-zinc-800/50 bg-black/30 backdrop-blur-md">
                <div className="max-w-2xl mx-auto flex items-center justify-between">
                    <button
                        onClick={handleBack}
                        disabled={currentStep === 1}
                        className="px-6 py-3 rounded-xl text-zinc-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>

                    <div className="flex gap-3">
                        {isOptionalStep && (
                            <button
                                onClick={handleSkip}
                                className="px-6 py-3 rounded-xl text-zinc-400 hover:text-white transition-colors"
                            >
                                Skip
                            </button>
                        )}
                        <button
                            onClick={handleNext}
                            disabled={!isStepValid() && !isOptionalStep && !isSummaryStep}
                            className={`px-8 py-3 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg ${isSummaryStep
                                ? 'bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 shadow-green-500/25 text-white'
                                : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-blue-500/25 text-white'
                                }`}
                        >
                            {isSaving ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    Setting up...
                                </>
                            ) : isSummaryStep ? (
                                <>
                                    Confirm
                                </>
                            ) : currentStep === totalSteps - 1 ? (
                                <>
                                    Review
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </>
                            ) : (
                                <>
                                    Continue
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
