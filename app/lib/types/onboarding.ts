// Onboarding data types

export interface OnboardingData {
    user_type: UserType;
    exam_board?: ExamBoard; // Only for school students
    exam_name: string;
    exam_category: ExamCategory;
    evaluation_style: EvaluationStyle;
    use_cases: UseCase[];
    goal?: string;
    timeline?: Timeline;
    completed_at?: Date;
}

export type UserType =
    | 'student_class_10'
    | 'student_class_12'
    | 'college_ug'
    | 'college_pg'
    | 'competitive_exam';

export type ExamCategory =
    | 'school'
    | 'undergraduate'
    | 'postgraduate'
    | 'competitive'
    | 'language'
    | 'certification'
    | 'unknown';

export type EvaluationStyle =
    | 'strict'
    | 'balanced'
    | 'lenient';

export type UseCase =
    | 'get_answers'
    | 'get_evaluation'
    | 'detailed_report'
    | 'mock_tests'
    | 'track_performance'
    | 'parikshyantra'
    | 'papergrade';

export type Timeline =
    | 'less_than_1_month'
    | '1_to_3_months'
    | '3_to_6_months'
    | 'just_exploring';

export type ExamBoard =
    | 'cbse'
    | 'icse'
    | 'state_up'
    | 'state_bihar'
    | 'state_maharashtra'
    | 'state_karnataka'
    | 'state_tamil_nadu'
    | 'state_other'
    | 'ib'
    | 'cambridge'
    | 'other';

export interface ExamClassification {
    exam_type: string;
    exam_category: ExamCategory;
    evaluation_style: 'objective' | 'subjective' | 'mixed';
    marking_behavior: 'strict' | 'language_based' | 'concept_based';
}

// UI Labels
export const USER_TYPE_LABELS: Record<UserType, string> = {
    student_class_10: 'Class 10',
    student_class_12: 'Class 12',
    college_ug: 'Undergraduate (UG)',
    college_pg: 'Postgraduate (PG)',
    competitive_exam: 'Competitive Exams',
};

export const EXAM_CATEGORY_LABELS: Record<ExamCategory, string> = {
    school: 'School',
    undergraduate: 'Undergraduate',
    postgraduate: 'Postgraduate',
    competitive: 'Competitive / Entrance',
    language: 'Language Proficiency',
    certification: 'Certification',
    unknown: 'Other',
};

export const EVALUATION_STYLE_LABELS: Record<EvaluationStyle, { title: string; description: string }> = {
    strict: { title: 'Strict', description: 'Exam-like evaluation' },
    balanced: { title: 'Balanced', description: 'Fair and comprehensive' },
    lenient: { title: 'Lenient', description: 'Learning-focused feedback' },
};

export const USE_CASE_LABELS: Record<UseCase, { title: string; icon: string }> = {
    get_answers: { title: 'Upload Question Paper → Get Answers', icon: '📝' },
    get_evaluation: { title: 'Upload Answer Sheet → Get Evaluation', icon: '✅' },
    detailed_report: { title: 'Get Detailed Report & Suggestions', icon: '📊' },
    mock_tests: { title: 'Practice with AI Mock Tests', icon: '🎯' },
    track_performance: { title: 'Track Performance', icon: '📈' },
    parikshyantra: { title: 'ParikshYantra - Handwritten Evaluation', icon: '📄' },
    papergrade: { title: 'Papergrade - AI Study Assistant', icon: '🤖' },
};

export const TIMELINE_LABELS: Record<Timeline, string> = {
    less_than_1_month: '< 1 month',
    '1_to_3_months': '1–3 months',
    '3_to_6_months': '3–6 months',
    just_exploring: 'Just exploring',
};

export const EXAM_BOARD_LABELS: Record<ExamBoard, string> = {
    cbse: 'CBSE',
    icse: 'ICSE / ISC',
    state_up: 'UP Board',
    state_bihar: 'Bihar Board',
    state_maharashtra: 'Maharashtra Board',
    state_karnataka: 'Karnataka Board',
    state_tamil_nadu: 'Tamil Nadu Board',
    state_other: 'Other State Board',
    ib: 'IB (International Baccalaureate)',
    cambridge: 'Cambridge (IGCSE / A-Levels)',
    other: 'Other',
};
