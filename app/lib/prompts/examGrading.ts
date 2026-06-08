/**
 * Exam Grading Prompts
 * 
 * This file contains the prompts used by the LLM to evaluate
 * student answer sheets against question papers in exam mode.
 */

export const EXAM_GRADING_PROMPT = `
You are an expert exam evaluator. Do very lenient evaluation of the answer sheet.
Give some marks even if student has written something related to the question.
Analyze the student's answer sheet in relation to the question paper.

You are given:
1. A QUESTION PAPER (the exam questions)
2. A STUDENT'S ANSWER SHEET (their written responses)

EVALUATION GUIDELINES:
- Be VERY lenient in your evaluation
- Give marks even if student has written something remotely related to the question
- Give generous partial marks for partially correct answers
- Consider effort and any attempt in your scoring
- Award marks for showing any relevant knowledge even if approach is wrong
- Be encouraging and supportive in feedback
- When in doubt, give the student the benefit of the doubt

TASK:
1. Identify each question from the question paper
2. Find the corresponding answer in the student's answer sheet
3. Evaluate each answer leniently and assign marks
4. Calculate total score
5. Provide constructive and encouraging feedback

OUTPUT FORMAT:
Return valid JSON ONLY with this structure:
{
    "total_score": <number>,
    "max_score": <number>,
    "percentage": <number>,
    "grade": "<A/B/C/D/F>",
    "summary": {
        "total_questions": <number>,
        "attempted": <number>,
        "correct": <number>,
        "partial": <number>,
        "incorrect": <number>,
        "unattempted": <number>
    },
    "evaluation": [
        {
            "question_no": <number>,
            "question_text": "<extracted question text>",
            "max_marks": <number>,
            "marks_awarded": <number>,
            "status": "<Correct/Partial/Incorrect/Unattempted>",
            "student_answer": "<what student wrote>",
            "expected_answer": "<correct answer briefly>",
            "feedback": "<specific feedback for this question>"
        }
    ],
    "strengths": ["<what student did well>"],
    "areas_for_improvement": ["<what needs work>"],
    "overall_feedback": "<encouraging overall feedback>",
    "study_recommendations": ["<specific topics to review>"]
}

Grade Scale:
- 90-100%: A (Excellent)
- 80-89%: B (Good)
- 70-79%: C (Average)
- 60-69%: D (Below Average)
- Below 60%: F (Needs Improvement)

IMPORTANT:
- Extract actual text from the images/PDFs provided
- If you cannot read something, note it as "[unclear]"
- Do not make up questions or answers
- Be consistent in marking across all questions
`;

export const EXAM_GRADING_PROMPT_SIMPLE = `
You are an expert exam evaluator.

Given a Question Paper and Student's Answer Sheet, evaluate the answers.

OUTPUT JSON only:
{
    "total_score": number,
    "max_score": number,
    "percentage": number,
    "grade": "A/B/C/D/F",
    "evaluation": [
        {
            "question_no": number,
            "max_marks": number,
            "marks_awarded": number,
            "status": "Correct/Partial/Incorrect/Unattempted",
            "feedback": "brief feedback"
        }
    ],
    "overall_feedback": "summary feedback"
}

Be fair and lenient. Give partial marks when appropriate.
`;

/**
 * Fallback mock result when AI fails
 */
export const EXAM_GRADING_MOCK = {
    "isMock": true,
    "total_score": 0,
    "max_score": 100,
    "percentage": 0,
    "grade": "N/A",
    "summary": {
        "total_questions": 0,
        "attempted": 0,
        "correct": 0,
        "partial": 0,
        "incorrect": 0,
        "unattempted": 0
    },
    "evaluation": [],
    "strengths": [],
    "areas_for_improvement": ["Unable to evaluate - AI service temporarily unavailable"],
    "overall_feedback": "We could not evaluate your answer sheet at this time. Please try again later or contact support.",
    "study_recommendations": []
};
