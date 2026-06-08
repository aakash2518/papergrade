import os
import json
import re
import time
from datetime import datetime
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.style import WD_STYLE_TYPE
from google.generativeai import configure, GenerativeModel
import google.generativeai as genai
from requests.exceptions import RequestException
from urllib3.exceptions import HTTPError
from docx2pdf import convert as docx_to_pdf

# Configure Gemini API with timeout settings
GEMINI_API_KEY = "AIzaSyCFF185ymUZx9NaKps_w-hWsaLXJPt_zYo"  
configure(api_key=GEMINI_API_KEY)

# Global configuration
MAX_RETRIES_PER_FILE = 3  # Reduced retries to avoid long waits
INITIAL_TIMEOUT = 300  # Reduced timeout to 5 minutes
BACKOFF_FACTOR = 2  # Exponential backoff factor
MAX_TIMEOUT = 600  # Maximum timeout in seconds (10 minutes)
DELAY_BETWEEN_RETRIES = 5  # seconds between retries for same file
DELAY_BETWEEN_QUESTIONS = 2  # seconds between processing different questions

model = genai.GenerativeModel(
    model_name="models/gemini-2.5-flash",
    generation_config={
        "temperature": 0.0,
        "top_p": 1.0,
        "top_k": 0,
        "max_output_tokens": 131072,
    }
)

def safe_float_conversion(value, default=0.0):
    """Safely convert a value to float, handling None and invalid cases."""
    if value is None:
        return default
    try:
        return float(value)
    except (ValueError, TypeError):
        return default

def extract_student_name(filename):
    """Extract student name from filename using common patterns."""
    # Remove file extension
    filename = os.path.splitext(filename)[0]
    
    # Common patterns to try
    patterns = [
        r'^(.*?)_answer',    # "JohnDoe_answer.pdf"
        r'^(.*?)_sheet',     # "JohnDoe_sheet.pdf"
        r'^(.*?)_exam',      # "JohnDoe_exam.pdf"
        r'^(.*?)_submission',# "JohnDoe_submission.pdf"
        r'answer_(.*)',      # "answer_JohnDoe.pdf"
        r'sheet_(.*)',       # "sheet_JohnDoe.pdf"
        r'(\w+\s\w+)',       # "John Doe.pdf"
    ]
    
    for pattern in patterns:
        match = re.search(pattern, filename, re.IGNORECASE)
        if match:
            name = match.group(1)
            # Clean up the name
            name = name.replace('_', ' ').replace('-', ' ').title()
            return name
    
    # If no pattern matches, return the filename (without extension)
    return filename.replace('_', ' ').title()

def evaluate_with_gemini(prompt: str, pdf_files: list = None) -> dict:
    """Send prompt and optional PDF files to Gemini API with retry logic and timeout handling."""
    current_timeout = INITIAL_TIMEOUT
    last_error = None
    uploaded_files = []

    try:
        for attempt in range(MAX_RETRIES_PER_FILE):
            try:
                # Clean up any previous uploads
                for uploaded_file in uploaded_files:
                    try:
                        genai.delete_file(uploaded_file.name)
                    except Exception:
                        pass
                uploaded_files = []

                # Upload files if provided
                parts = [prompt]
                if pdf_files:
                    for pdf_file in pdf_files:
                        try:
                            print(f"Attempt {attempt + 1}: Uploading {os.path.basename(pdf_file)}...")
                            uploaded_file = genai.upload_file(pdf_file)
                            parts.append(uploaded_file)
                            uploaded_files.append(uploaded_file)
                        except Exception as upload_error:
                            print(f"Error uploading {pdf_file}: {str(upload_error)}")
                            raise

                # Generate content with timeout
                print(f"Attempt {attempt + 1}: Sending to Gemini API (timeout: {current_timeout}s)...")
                start_time = time.time()
                
                response = model.generate_content(
                    parts,
                    request_options={"timeout": current_timeout}
                )
                
                processing_time = time.time() - start_time
                print(f"API call completed in {processing_time:.1f} seconds")

                # Try to parse JSON response
                try:
                    # Find JSON in response
                    json_match = re.search(r'\{.*\}', response.text, re.DOTALL)
                    if json_match:
                        json_str = json_match.group()
                        evaluation_data = json.loads(json_str)
                        
                        # Ensure it's a dictionary
                        if not isinstance(evaluation_data, dict):
                            evaluation_data = {"response": response.text}
                            
                        return evaluation_data
                    else:
                        return {
                            "response": response.text,
                            "error": "No JSON found in response"
                        }
                except json.JSONDecodeError:
                    # If not JSON, return the raw text in a structured format
                    return {
                        "response": response.text,
                        "error": "Could not parse JSON response from Gemini"
                    }
                    
            except (RequestException, HTTPError, TimeoutError) as e:
                last_error = str(e)
                print(f"Network error on attempt {attempt + 1}: {last_error}")
                
                if attempt < MAX_RETRIES_PER_FILE - 1:
                    # Exponential backoff
                    sleep_time = (BACKOFF_FACTOR ** attempt) * DELAY_BETWEEN_RETRIES
                    print(f"Waiting {sleep_time} seconds before retry...")
                    time.sleep(sleep_time)
                    current_timeout = min(current_timeout * BACKOFF_FACTOR, MAX_TIMEOUT)
                continue
                
            except Exception as e:
                last_error = str(e)
                print(f"Unexpected error on attempt {attempt + 1}: {last_error}")
                break
                
        return {
            "error": f"All attempts failed. Last error: {last_error}",
            "response": None
        }
        
    finally:
        # Clean up any remaining uploaded files
        for uploaded_file in uploaded_files:
            try:
                genai.delete_file(uploaded_file.name)
            except Exception:
                pass

def extract_all_questions_and_answers(question_paper_pdf: str, answer_key_pdf: str) -> dict:
    """Extract all questions and answers in a single API call for efficiency."""
    prompt = """
    Analyze the provided question paper and answer key to extract all questions and their corresponding answers.
    
    IMPORTANT INSTRUCTIONS:
    - Identify questions that follow the pattern Q[number] (e.g., Q1, Q2, Q3). Only these should be considered valid questions.
    - Subparts like (i), (ii), (1), etc., should not be treated as separate questions. They are part of the main question.
    - For each question, extract:
        * question_number (e.g., Q1, Q2)
        * question_text (the full text of the question)
        * max_marks (the maximum marks for this question)
        * answer_text (the model answer for this question)
    
    Return the data in JSON format with the question numbers as keys:
    {
        "Q1": {
            "question_text": "Full text of question 1",
            "max_marks": 5,
            "answer_text": "Model answer for question 1"
        },
        "Q2": {
            "question_text": "Full text of question 2",
            "max_marks": 10,
            "answer_text": "Model answer for question 2"
        }
    }
    """
    
    evaluation_data = evaluate_with_gemini(prompt, [question_paper_pdf, answer_key_pdf])
    
    if "error" in evaluation_data:
        print(f"Error extracting questions and answers: {evaluation_data['error']}")
        return {}
    
    return evaluation_data

def evaluate_student_answers(answer_sheet_pdf: str, questions_data: dict, student_name: str) -> dict:
    """Evaluate all student answers in a single API call with detailed instructions."""
    # Create a formatted string of all questions for the prompt
    questions_list = []
    for q_num, q_data in questions_data.items():
        questions_list.append(f"{q_num}: {q_data.get('question_text', '')} (Max Marks: {q_data.get('max_marks', 0)})")
    
    questions_text = "\n".join(questions_list)
    
    prompt = f"""
    You are an expert exam evaluator. Analyze the student's answer sheet and evaluate their responses.
    
    STUDENT NAME: {student_name}
    
    QUESTIONS:
    {questions_text}
    
    IMPORTANT EVALUATION CRITERIA:
    1. For each question, provide a concise academic description of the student's answer
    2. Note the page number where each answer appears
    3. Accurately mark which questions were attempted (minimum 3 meaningful words or complete solution)
    4. Compare the student's answer with the answer key (provided in the questions data)
    5. Assign marks out of the total (max_marks for each question)
    6. Justify deduction if marks are lost
    7. Be objective and consistent
    8. Adopt a BALANCED AND FAIR evaluation approach like a human teacher
    9. Do Step-wise Marking for each Answer written by the student
    10. Award marks only if the answer directly addresses what is asked
    11. In Coding questions, if the student hasn't written code, deduct marks for it
    12. Follow step marking during evaluation - award partial marks for partially correct answers
    13. Deduct marks proportionally based on the weightage of each part
    14. Do a Overall BALANCED Evaluation - don't go too lenient or too tough
    15. If a Student has Crossed the Answer then don't consider it
    16. If a Student has solved the same question more than once, evaluate the best attempt
    17. Do not unnecessarily deduct student's marks , give a valid reason for each deduction.
    
    Generate the evaluation in JSON format with these sections:
    - "student_name": "{student_name}",
    - "summary": Contains total_questions, attempted, total_marks, marks_obtained, percentage, grade, comment
    - "questions": For each question, include:
        * question_text
        * answer_description (academic description of student's response)
        * page_number (where answer appears in sheet)
        * marks_awarded
        * max_marks
        * evaluation_comments
        * attempted (boolean)
    - "conclusion": With summary and recommendations

    Example structure:
    {{
        "student_name": "{student_name}",
        "summary": {{
            "total_questions": 12,
            "attempted": 11,
            "total_marks": 100,
            "marks_obtained": 65.5,
            "percentage": 65.5,
            "grade": "Good Performance",
            "comment": "The student's score of 65.5% indicates a good understanding..."
        }},
        "questions": {{
            "Q1": {{
                "question_text": "Explain the use of rubrics in portfolio assessment.",
                "answer_description": "The student stated that rubrics aid in easy evaluation and create a 'mind map of grading' for students...",
                "page_number": 3,
                "marks_awarded": 3.0,
                "max_marks": 5,
                "attempted": true,
                "evaluation_comments": "The student correctly identifies that rubrics clarify grading and guide student work..."
            }},
            "Q2": {{
                "question_text": "Describe the characteristics of a good assessment tool.",
                "answer_description": "Not attempted by the student.",
                "page_number": null,
                "marks_awarded": 0.0,
                "max_marks": 5,
                "attempted": false,
                "evaluation_comments": "Not attempted by the student."
            }}
        }},
        "conclusion": {{
            "summary": "The student has demonstrated...",
            "recommendations": [
                "Precision in Definitions...",
                "Completeness of Answers..."
            ]
        }}
    }}
    """
    
    evaluation_data = evaluate_with_gemini(prompt, [answer_sheet_pdf])
    
    if "error" in evaluation_data:
        print(f"Error evaluating student answers: {evaluation_data['error']}")
        return evaluation_data
    
    # Ensure we have a valid response structure
    if "questions" not in evaluation_data:
        evaluation_data["questions"] = {}
    
    if "summary" not in evaluation_data:
        evaluation_data["summary"] = {
            "total_questions": len(questions_data),
            "attempted": 0,
            "total_marks": sum(safe_float_conversion(q.get("max_marks", 0)) for q in questions_data.values()),
            "marks_obtained": 0,
            "percentage": 0,
            "grade": "Not Available",
            "comment": "Evaluation could not be completed properly"
        }
    
    if "conclusion" not in evaluation_data:
        evaluation_data["conclusion"] = {
            "summary": "Evaluation could not be completed properly",
            "recommendations": ["Review the answer sheet manually"]
        }
    
    # Ensure student name is included
    evaluation_data["student_name"] = student_name
    
    return evaluation_data

def generate_full_evaluation_report(question_paper_pdf: str, 
                                 answer_sheet_pdf: str, 
                                 answer_key_pdf: str,
                                 student_name: str = None) -> dict:
    """
    Generate complete evaluation report with a balanced approach for accuracy and efficiency.
    """
    if student_name is None:
        student_name = extract_student_name(os.path.basename(answer_sheet_pdf))
    
    print(f"Processing evaluation for {student_name}...")
    
    # Step 1: Extract all questions and answers in one go
    print("Extracting questions and answers from question paper and answer key...")
    questions_data = extract_all_questions_and_answers(question_paper_pdf, answer_key_pdf)
    if not questions_data:
        return {
            "error": "Failed to extract questions and answers from question paper and answer key",
            "response": None
        }
    
    # Step 2: Evaluate all student answers in one go
    print("Evaluating student answers...")
    evaluation_data = evaluate_student_answers(answer_sheet_pdf, questions_data, student_name)
    
    if "error" in evaluation_data:
        return evaluation_data
    
    # Step 3: Validate and enhance the evaluation data
    total_questions = len(questions_data)
    attempted = sum(1 for q in evaluation_data.get("questions", {}).values() if q.get("attempted", False))
    total_marks = sum(safe_float_conversion(q.get("max_marks", 0)) for q in questions_data.values())
    marks_obtained = sum(safe_float_conversion(q.get("marks_awarded", 0)) for q in evaluation_data.get("questions", {}).values())
    percentage = (marks_obtained / total_marks * 100) if total_marks > 0 else 0
    
    # Determine grade based on percentage
    if percentage >= 90:
        grade = "Excellent"
    elif percentage >= 80:
        grade = "Very Good"
    elif percentage >= 70:
        grade = "Good"
    elif percentage >= 60:
        grade = "Satisfactory"
    elif percentage >= 50:
        grade = "Needs Improvement"
    else:
        grade = "Poor"
    
    # Update summary
    evaluation_data["summary"] = {
        "total_questions": total_questions,
        "attempted": attempted,
        "total_marks": total_marks,
        "marks_obtained": marks_obtained,
        "percentage": percentage,
        "grade": grade,
        "comment": evaluation_data.get("summary", {}).get("comment", f"The student scored {percentage:.1f}% on the exam.")
    }
    
    return evaluation_data

def add_horizontal_line(doc):
    """Add a horizontal line to the document."""
    p = doc.add_paragraph()
    p.add_run().add_break(WD_BREAK.LINE)
    p.add_run("_" * 70)
    p.add_run().add_break(WD_BREAK.LINE)
    doc.add_paragraph()

def generate_report_docx(evaluation_data: dict, output_path: str):
    """Generate DOCX report from evaluation data with professional formatting."""
    doc = Document()
    
    # Set default font (Cambria for body text)
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Cambria'
    font.size = Pt(12)

    # Title with Calibri font
    title = doc.add_heading("EXAM EVALUATION REPORT: DETAILED ASSESSMENT", level=1)
    title.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    title_style = doc.styles['Heading 1']
    title_font = title_style.font
    title_font.name = 'Calibri'
    title_font.size = Pt(20)
    title_font.bold = True
    
    # Add space after title
    doc.add_paragraph()

    # Metadata - Calibri
    metadata = doc.add_paragraph()
    metadata.style = doc.styles['Normal']
    
    # Safely get student name
    student_name = evaluation_data.get('student_name', 'Unknown Student')
    metadata_run = metadata.add_run(f"Student Name: {student_name}\n")
    metadata_run.font.name = 'Calibri'
    metadata_run.bold = True
    
    metadata_run = metadata.add_run("Evaluation Method: Answer Key Utilized")
    metadata_run.font.name = 'Calibri'
    metadata_run.bold = True
    doc.add_paragraph()
    
    # Evaluation Summary heading - Calibri
    summary_heading = doc.add_heading("Evaluation Summary", level=2)
    summary_heading.style = doc.styles['Heading 2']
    summary_font = summary_heading.style.font
    summary_font.name = 'Calibri'
    summary_font.size = Pt(16)
    summary_font.bold = True
    doc.add_paragraph()
    
    # Summary table
    table = doc.add_table(rows=7, cols=2)
    table.style = 'Table Grid'
    table.autofit = False
    
    # Set column widths
    for row in table.rows:
        row.cells[0].width = Pt(150)
        row.cells[1].width = Pt(300)
    
    # Header - Calibri
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = "Metric"
    hdr_cells[1].text = "Details"
    for cell in hdr_cells:
        cell.paragraphs[0].runs[0].font.name = 'Calibri'
        cell.paragraphs[0].runs[0].font.bold = True
    
    # Safely get summary data with defaults
    summary = evaluation_data.get('summary', {})
    total_questions = summary.get('total_questions', 0)
    attempted = summary.get('attempted', 0)
    total_marks = summary.get('total_marks', 0)
    marks_obtained = safe_float_conversion(summary.get('marks_obtained', 0))
    percentage = safe_float_conversion(summary.get('percentage', 0))
    grade = summary.get('grade', 'Not Available')
    
    # Data - Cambria for content
    metrics = [
        ("Total Questions", f"{total_questions}"),
        ("Answers Attempted", f"{attempted} ({(attempted/total_questions*100):.1f}%)" if total_questions > 0 else "0 (0%)"),
        ("Total Marks Available", str(total_marks)),
        ("Marks Obtained", f"{marks_obtained:.1f}"),
        ("Percentage Score", f"{percentage:.1f}%"),
        ("Overall Grade", grade)
    ]
    
    for i, (metric, value) in enumerate(metrics, 1):
        row_cells = table.rows[i].cells
        row_cells[0].text = metric
        row_cells[1].text = str(value)
        
        # Metric column - Calibri
        row_cells[0].paragraphs[0].runs[0].font.name = 'Calibri'
        
        # Value column - Cambria
        if len(row_cells[1].paragraphs[0].runs) == 0:
            run = row_cells[1].paragraphs[0].add_run(str(value))
            run.font.name = 'Cambria'
        else:
            row_cells[1].paragraphs[0].runs[0].font.name = 'Cambria'
        
        if metric in ["Marks Obtained", "Percentage Score", "Overall Grade"]:
            if len(row_cells[1].paragraphs[0].runs) > 0:
                row_cells[1].paragraphs[0].runs[0].font.bold = True
            else:
                run = row_cells[1].paragraphs[0].add_run(str(value))
                run.font.bold = True
    
    # Performance comment - Cambria
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.add_run("Performance Comment:").bold = True
    p.runs[0].font.name = 'Calibri'
    
    comment = summary.get('comment', 'No evaluation comments available')
    doc.add_paragraph(comment)
    add_horizontal_line(doc)
    
    # Questions Attempted Table heading - Calibri
    marks_heading = doc.add_heading("Questions Attempted Summary", level=2)
    marks_heading.style = doc.styles['Heading 2']
    marks_font = marks_heading.style.font
    marks_font.name = 'Calibri'
    marks_font.size = Pt(16)
    marks_font.bold = True
    doc.add_paragraph()
    
    # Create Questions Attempted table
    questions = evaluation_data.get("questions", {})
    
    # Calculate total rows needed: 1 header + 1 per question + 1 total row
    total_rows = 1 + len(questions) + 1
    
    marks_table = doc.add_table(rows=total_rows, cols=4)
    marks_table.style = 'Table Grid'
    
    # Set column widths
    for row in marks_table.rows:
        row.cells[0].width = Pt(100)
        row.cells[1].width = Pt(100)
        row.cells[2].width = Pt(100)
        row.cells[3].width = Pt(100)
    
    # Headers - Calibri
    hdr = marks_table.rows[0].cells
    hdr[0].text = "Question No."
    hdr[1].text = "Attempted"
    hdr[2].text = "Marks"
    hdr[3].text = "Max Marks"
    for cell in hdr:
        cell.paragraphs[0].runs[0].font.name = 'Calibri'
        cell.paragraphs[0].runs[0].font.bold = True
    
    # Questions - Cambria for content
    row_idx = 1  # Start after header row
    
    # Sort questions by their ID (Q1, Q2, Q3, etc.)
    sorted_questions = sorted(
        questions.items(),
        key=lambda x: int(re.search(r'Q(\d+)', x[0]).group(1)) if re.search(r'Q(\d+)', x[0]) else float('inf')
    )
    
    for q_id, q_data in sorted_questions:
        # Add question row - Cambria for content
        row = marks_table.rows[row_idx].cells
        row[0].text = q_id
        row[0].paragraphs[0].runs[0].font.name = 'Cambria'
        
        # Attempted status with colored symbol
        attempted = q_data.get('attempted', False)
        row[1].text = "✔" if attempted else "✘"
        row[1].paragraphs[0].runs[0].font.color.rgb = RGBColor(0, 128, 0) if attempted else RGBColor(255, 0, 0)
        row[1].paragraphs[0].runs[0].font.name = 'Cambria'
        
        # Marks in "obtained/max" format
        marks_awarded = safe_float_conversion(q_data.get('marks_awarded', 0))
        row[2].text = f"{marks_awarded:.1f}"
        row[2].paragraphs[0].runs[0].font.name = 'Cambria'
        
        # Max marks
        max_marks = safe_float_conversion(q_data.get("max_marks", 0))
        row[3].text = str(max_marks)
        row[3].paragraphs[0].runs[0].font.name = 'Cambria'
        
        row_idx += 1
    
    # Total row - Calibri
    total_row = marks_table.rows[row_idx].cells
    total_row[0].text = "TOTAL"
    total_row[0].paragraphs[0].runs[0].font.name = 'Calibri'
    total_row[0].paragraphs[0].runs[0].font.bold = True
    
    total_row[2].text = f"{marks_obtained:.1f}"
    total_row[2].paragraphs[0].runs[0].font.name = 'Calibri'
    total_row[2].paragraphs[0].runs[0].font.bold = True
    
    total_row[3].text = str(total_marks)
    total_row[3].paragraphs[0].runs[0].font.name = 'Calibri'
    total_row[3].paragraphs[0].runs[0].font.bold = True
    
    add_horizontal_line(doc)
    
    # Detailed Evaluation heading - Calibri
    detailed_heading = doc.add_heading("Detailed Question Evaluation", level=2)
    detailed_heading.style = doc.styles['Heading 2']
    detailed_font = detailed_heading.style.font
    detailed_font.name = 'Calibri'
    detailed_font.size = Pt(16)
    detailed_font.bold = True
    doc.add_paragraph()
    
    # Questions evaluation
    for q_id, q_data in sorted_questions:
        # Question header - Calibri
        question_header = doc.add_paragraph()
        question_header.add_run(f"Question {q_id}").bold = True
        question_header.runs[0].font.name = 'Calibri'
        
        # Question Text - Calibri bold
        p = doc.add_paragraph()
        p.add_run("Question Text: ").bold = True
        p.runs[0].font.name = 'Calibri'
        p.add_run(q_data.get("question_text", "Question text not available"))
        p.runs[1].font.name = 'Cambria'
        
        # Page Reference - Calibri italic
        if q_data.get('page_number'):
            p = doc.add_paragraph()
            p.add_run(f"Page Reference: {q_data['page_number']}").italic = True
            p.runs[0].font.name = 'Calibri'
        
        # Student's Answer - Calibri bold label, Cambria content
        p = doc.add_paragraph()
        p.add_run("Student's Answer: ").bold = True
        p.runs[0].font.name = 'Calibri'
        doc.add_paragraph(q_data.get("answer_description", "No answer description available"))
        
        # Evaluation Comments - Calibri bold label, Cambria content
        p = doc.add_paragraph()
        p.add_run("Evaluation Comments: ").bold = True
        p.runs[0].font.name = 'Calibri'
        doc.add_paragraph(q_data.get("evaluation_comments", "No evaluation comments available"))
        
        # Marks Awarded - Calibri bold label, Cambria content
        p = doc.add_paragraph()
        p.add_run("Marks Awarded: ").bold = True
        p.runs[0].font.name = 'Calibri'
        marks_awarded = safe_float_conversion(q_data.get('marks_awarded', 0))
        max_marks = safe_float_conversion(q_data.get('max_marks', 0))
        doc.add_paragraph(f"{marks_awarded:.1f}/{max_marks}")
        
        # Add horizontal line after each question
        add_horizontal_line(doc)
    
    # Conclusion heading - Calibri
    conclusion_heading = doc.add_heading("Conclusion and Recommendations", level=2)
    conclusion_heading.style = doc.styles['Heading 2']
    conclusion_font = conclusion_heading.style.font
    conclusion_font.name = 'Calibri'
    conclusion_font.size = Pt(16)
    conclusion_font.bold = True
    
    conclusion = evaluation_data.get("conclusion", {})
    doc.add_paragraph(conclusion.get("summary", "No conclusion summary available"))
    doc.add_paragraph()
    
    # Recommendations heading - Calibri
    rec_heading = doc.add_heading("Recommendations", level=3)
    rec_heading.style = doc.styles['Heading 3']
    rec_font = rec_heading.style.font
    rec_font.name = 'Calibri'
    rec_font.size = Pt(14)
    rec_font.bold = True
    
    # Recommendations content - Cambria with bullet points
    recommendations = conclusion.get("recommendations", ["No recommendations available"])
    for rec in recommendations:
        # Split recommendation into title and content if it contains a colon
        if isinstance(rec, str) and ':' in rec:
            title, content = rec.split(':', 1)
            p = doc.add_paragraph(style='List Bullet')
            p.add_run(title + ":").bold = True
            p.add_run(content)
            for run in p.runs:
                run.font.name = 'Cambria'
        else:
            doc.add_paragraph(str(rec), style='List Bullet')
            for para in doc.paragraphs:
                if para.text == str(rec):
                    for run in para.runs:
                        run.font.name = 'Cambria'
    
    doc.save(output_path)

def process_single_answer_sheet(question_paper: str, answer_key: str, answer_sheet_path: str, evaluations_folder: str, log_file: str):
    """Process a single answer sheet with retry logic until success."""
    student_name = extract_student_name(os.path.basename(answer_sheet_path))
    output_filename = os.path.splitext(os.path.basename(answer_sheet_path))[0] + "_evaluation.docx"
    output_path = os.path.join(evaluations_folder, output_filename)
    
    attempt = 0
    max_attempts = MAX_RETRIES_PER_FILE * 2  # Double the retries for complete processing
    
    while attempt < max_attempts:
        attempt += 1
        print(f"\nProcessing attempt {attempt} of {max_attempts} for {os.path.basename(answer_sheet_path)}")
        
        try:
            # Get full evaluation from Gemini
            print("Sending PDFs to Gemini API...")
            start_time = time.time()
            
            evaluation_data = generate_full_evaluation_report(
                question_paper,
                answer_sheet_path,
                answer_key,
                student_name
            )
            
            processing_time = time.time() - start_time
            print(f"Evaluation completed in {processing_time:.1f} seconds")
            
            # Check for errors in evaluation data
            if "error" in evaluation_data:
                error_msg = f"Attempt {attempt} failed for {os.path.basename(answer_sheet_path)}: {evaluation_data['error']}"
                print(error_msg)
                with open(log_file, 'a+') as log:
                    log.write(f"{datetime.now().strftime('%H:%M:%S')} - {error_msg}\n")
                
                if attempt < max_attempts:
                    sleep_time = (BACKOFF_FACTOR ** attempt) * DELAY_BETWEEN_RETRIES
                    print(f"Waiting {sleep_time} seconds before retry...")
                    time.sleep(sleep_time)
                continue
            
            # Generate DOCX report
            print("Generating DOCX report...")
            generate_report_docx(evaluation_data, output_path)
            
            # Convert DOCX to PDF
            pdf_path = output_path.replace('.docx', '.pdf')
            try:
                print("Converting to PDF...")
                docx_to_pdf(output_path, pdf_path)
                print(f"Successfully generated PDF: {pdf_path}")
            except Exception as pdf_error:
                print(f"Warning: PDF conversion failed: {pdf_error}")
            
            print(f"Successfully generated report: {output_path}")
            with open(log_file, 'a') as log:
                log.write(f"{datetime.now().strftime('%H:%M:%S')} - Successfully processed {os.path.basename(answer_sheet_path)}\n")
            return True
            
        except Exception as e:
            error_msg = f"Attempt {attempt} failed for {os.path.basename(answer_sheet_path)}: {str(e)}"
            print(error_msg)
            with open(log_file, 'a') as log:
                log.write(f"{datetime.now().strftime('%H:%M:%S')} - {error_msg}\n")
            
            if attempt < max_attempts:
                sleep_time = (BACKOFF_FACTOR ** attempt) * DELAY_BETWEEN_RETRIES
                print(f"Waiting {sleep_time} seconds before retry...")
                time.sleep(sleep_time)
    
    # If we get here, all attempts failed
    try:
        error_data = {
            "student_name": student_name,
            "summary": {
                "total_questions": 0,
                "attempted": 0,
                "total_marks": 0,
                "marks_obtained": 0,
                "percentage": 0,
                "grade": "Error",
                "comment": f"Failed after {max_attempts} attempts. Last error: {error_msg}"
            },
            "questions": {},
            "conclusion": {
                "summary": "Evaluation could not be completed due to persistent errors",
                "recommendations": ["Please review the answer sheet manually"]
            }
        }
        output_filename = os.path.splitext(os.path.basename(answer_sheet_path))[0] + "_ERROR_evaluation.docx"
        output_path = os.path.join(evaluations_folder, output_filename)
        generate_report_docx(error_data, output_path)
        print(f"Generated error report: {output_path}")
    except Exception as e2:
        error_msg = f"Failed to generate error report for {os.path.basename(answer_sheet_path)}: {str(e2)}"
        print(error_msg)
        with open(log_file, 'a') as log:
            log.write(f"{datetime.now().strftime('%H:%M:%S')} - {error_msg}\n")
    
    return False

def process_answer_sheets(question_paper: str, answer_key: str, answer_sheets_folder: str):
    """Process all answer sheets in the folder and generate individual reports."""
    # Create Output folder inside Data
    evaluations_folder = os.path.join(os.path.dirname(answer_sheets_folder), "Output")
    os.makedirs(evaluations_folder, exist_ok=True)
    
    # Get all PDF files in the answer sheets folder
    answer_sheet_files = [f for f in os.listdir(answer_sheets_folder) 
                         if f.lower().endswith('.pdf') and f != answer_key]
    
    if not answer_sheet_files:
        print("No answer sheet PDFs found in the specified folder.")
        return
    
    print(f"Found {len(answer_sheet_files)} answer sheets to process...")
    
    # Create a log file for errors
    log_file = os.path.join(evaluations_folder, "evaluation_log.txt")
    with open(log_file, 'a+') as log:
        log.write(f"\n\nEvaluation Log - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        log.write("="*50 + "\n\n")
    
    successful = 0
    failed = 0
    
    for i, answer_sheet in enumerate(answer_sheet_files, 1):
        answer_sheet_path = os.path.join(answer_sheets_folder, answer_sheet)
        
        print(f"\nProcessing {i}/{len(answer_sheet_files)}: {answer_sheet}")
        
        if process_single_answer_sheet(question_paper, answer_key, answer_sheet_path, evaluations_folder, log_file):
            successful += 1
        else:
            failed += 1
    
    print("\nProcessing complete!")
    print(f"Successfully processed: {successful}")
    print(f"Failed to process: {failed}")
    print(f"Reports saved in: {evaluations_folder}")
    print(f"Error log saved in: {log_file}")

def validate_file_path(path, description):
    """Validate that a file or directory exists."""
    if not os.path.exists(path):
        print(f"Error: {description} not found at {path}")
        return False
    return True

def main():
    print("Starting Exam Evaluation System")
    print("=" * 50)
    
    # Input files and folders (script runs from Data folder)
    question_paper = "question_paper.pdf"
    answer_key = "answer_key.pdf"
    answer_sheets_folder = "answer sheets"
    
    # Verify input files exist
    if not validate_file_path(question_paper, "Question paper"):
        return
    
    if not validate_file_path(answer_key, "Answer key"):
        return
    
    if not validate_file_path(answer_sheets_folder, "Answer sheets folder"):
        return
    
    # Process all answer sheets
    try:
        start_time = time.time()
        process_answer_sheets(
            question_paper=question_paper,
            answer_key=answer_key,
            answer_sheets_folder=answer_sheets_folder
        )
        total_time = time.time() - start_time
        print(f"\nTotal processing time: {total_time:.1f} seconds")
    except KeyboardInterrupt:
        print("\nProcess interrupted by user. Exiting...")
    except Exception as e:
        print(f"\nFatal error in main processing: {str(e)}")

if __name__ == "__main__":
    main()
