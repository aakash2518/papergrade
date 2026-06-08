import os
import json
import logging
import time
import PyPDF2
from flask import Flask, render_template, request, jsonify, send_from_directory, redirect, url_for
from werkzeug.utils import secure_filename
import google.generativeai as genai
from docx import Document
from datetime import datetime
import base64
from google.api_core import exceptions
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_PARAGRAPH_ALIGNMENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

app = Flask(__name__)
app.config.update({
    'UPLOAD_FOLDER': 'uploads',
    'PROCESSED_FOLDER': 'processed',
    'ALLOWED_EXTENSIONS': {'pdf'},
    'MAX_CONTENT_LENGTH': 16 * 1024 * 1024,
    'SECRET_KEY': 'your-secret-key-here',
    'MAX_PAGES_PER_CHUNK': 10
})

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure Gemini with API Key
genai.configure(api_key="AIzaSyC0dFQ7eTW4F6XLWuKtAkwmDoc9TiEaX_M")
model = genai.GenerativeModel('gemini-1.5-flash')

# Ensure directories exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['PROCESSED_FOLDER'], exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

def encode_file_to_base64(file_path):
    with open(file_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")

def set_cell_border(cell, **kwargs):
    """
    Set cell border. Usage:
    set_cell_border(
        cell,
        top={"sz": 12, "val": "single", "color": "#FF0000", "space": "0"},
        bottom={"sz": 12, "color": "#00FF00", "val": "single"},
        start={"sz": 24, "val": "dashed", "shadow": "true"},
        end={"sz": 12, "val": "dashed"},
    )
    """
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    
    # Check for tag existence, if none found, then create one
    tcBorders = tcPr.first_child_found_in("w:tcBorders")
    if tcBorders is None:
        tcBorders = OxmlElement('w:tcBorders')
        tcPr.append(tcBorders)
    
    # List over all available tags
    for edge in ('start', 'top', 'end', 'bottom', 'insideH', 'insideV'):
        edge_data = kwargs.get(edge)
        if edge_data:
            tag = OxmlElement(f"w:{edge}")
            
            for key in edge_data:
                if key == "val":
                    tag.set(qn(f"w:{key}"), edge_data[key])
                elif key == "color":
                    color = edge_data[key].lstrip('#')
                    tag.set(qn(f"w:{key}"), color)
                else:
                    tag.set(qn(f"w:{key}"), str(edge_data[key]))
            
            tcBorders.append(tag)

def process_files_with_gemini(question_paper_path, answer_sheet_path, answer_key_path=None):
    try:
        question_paper_base64 = encode_file_to_base64(question_paper_path)
        answer_sheet_base64 = encode_file_to_base64(answer_sheet_path)
        
        # Base prompt parts
        prompt_parts = [
            "You are an expert exam evaluator. Do very lenient evaluation of the answer sheet. "
            "Give some marks even if student has written something related to the question. "
            "Analyze the student's answer sheet in relation to the question paper"
        ]
        
        # Add answer key information if provided
        if answer_key_path:
            answer_key_base64 = encode_file_to_base64(answer_key_path)
            prompt_parts[0] += " and the provided answer key"
            prompt_parts.extend([
                {
                    "mime_type": "application/pdf",
                    "data": answer_key_base64
                }
            ])
        
        # Add the rest of the prompt
        prompt_parts.extend([
            " to provide:\n\n"
            "1. For each question, include these exact sections:\n"
            "   **Question [X]:** [Full question text]\n"
            "   **Student's Answer:** [The student's exact answer, verbatim]\n"
            "   **Marks Scored:** [X]/[Y] (with explanation if partial marks)\n"
            "   **Feedback:** [Detailed feedback on strengths/weaknesses]\n\n"
            "2. Summary section with this exact format:\n"
            "**4. Summary:**\n\n"
            "* **Total Questions in the Paper:** [number]\n"
            "* **Total Answers Attempted:** [number]\n"
            "* **Total Marks Available:** [number]\n"
            "* **Total Marks Obtained:** [number]\n"
            "* **Percentage Score:** [percentage]%\n"
            "* **Overall Grade:** [grade]\n\n"
            "Ensure each question evaluation is clearly separated and follows the specified format exactly.",
            {
                "mime_type": "application/pdf",
                "data": question_paper_base64
            },
            {
                "mime_type": "application/pdf",
                "data": answer_sheet_base64
            }
        ])

        response = model.generate_content(prompt_parts)
        evaluation_text = response.text

        # Parse summary data
        summary = {
            "total_questions": 0,
            "total_answers": 0,
            "total_marks": 0,
            "marks_awarded": 0,
            "percentage": 0,
            "grade": "N/A",
            "processed_at": datetime.now().isoformat(),
            "answer_key_used": answer_key_path is not None
        }

        try:
            summary_start = evaluation_text.find("**4. Summary:**")
            if summary_start != -1:
                summary_section = evaluation_text[summary_start:]
                metrics = {
                    "Total Questions in the Paper": "total_questions",
                    "Total Answers Attempted": "total_answers",
                    "Total Marks Available": "total_marks",
                    "Total Marks Obtained": "marks_awarded",
                    "Percentage Score": "percentage",
                    "Overall Grade": "grade"
                }
                
                for line in summary_section.split('\n'):
                    line = line.strip()
                    if line.startswith('* **'):
                        for metric, key in metrics.items():
                            if metric in line:
                                value_part = line.split(':**')[-1].strip()
                                value_part = value_part.replace('*', '').replace('%', '').strip()
                                try:
                                    if key in ['total_questions', 'total_answers', 'total_marks']:
                                        summary[key] = int(value_part)
                                    elif key in ['marks_awarded', 'percentage']:
                                        summary[key] = float(value_part)
                                    else:
                                        summary[key] = value_part
                                except ValueError:
                                    summary[key] = value_part
                                break

        except Exception as e:
            logger.warning(f"Could not fully parse evaluation summary: {e}")

        return {
            "evaluation_text": evaluation_text,
            "summary": summary
        }

    except Exception as e:
        logger.error(f"Error processing files: {e}")
        return None

def create_word_report(evaluation_data, filename):
    try:
        doc = Document()
        
        # Set document margins
        section = doc.sections[0]
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        
        # Add title page
        title = doc.add_paragraph()
        title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        # Title text
        title_run = title.add_run("EXAM EVALUATION REPORT\n")
        title_run.font.size = Pt(20)
        title_run.font.bold = True
        title_run.font.color.rgb = RGBColor(0x2A, 0x54, 0x8A)  # Dark blue
        
        # Subtitle
        subtitle = doc.add_paragraph()
        subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
        subtitle_run = subtitle.add_run("Detailed Assessment Report\n")
        subtitle_run.font.size = Pt(14)
        subtitle_run.font.color.rgb = RGBColor(0x44, 0x72, 0xC4)  # Medium blue
        
        # Date and time
        date_para = doc.add_paragraph()
        date_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        date_run = date_para.add_run(f"Generated on: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}\n")
        date_run.font.size = Pt(11)
        date_run.font.color.rgb = RGBColor(0x70, 0x70, 0x70)  # Gray
        
        # Add evaluation method information
        method_para = doc.add_paragraph()
        method_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        method_text = "Evaluation Method: "
        if evaluation_data.get('summary', {}).get('answer_key_used', False):
            method_text += "Used provided answer key for evaluation"
        else:
            method_text += "Automated evaluation without answer key"
        method_run = method_para.add_run(method_text)
        method_run.font.size = Pt(11)
        method_run.font.italic = True
        method_run.font.color.rgb = RGBColor(0x70, 0x70, 0x70)
        
        # Add spacing
        doc.add_paragraph("\n" * 3)
        
        # Summary section
        summary_heading = doc.add_heading('Evaluation Summary', level=1)
        summary_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
        summary_heading.runs[0].font.color.rgb = RGBColor(0x2A, 0x54, 0x8A)
        
        summary = evaluation_data.get('summary', {})
        
        # Create summary table
        table = doc.add_table(rows=7, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.style = 'Table Grid'
        table.autofit = False
        table.allow_autofit = False
        
        # Set column widths
        for row in table.rows:
            row.cells[0].width = Inches(2.5)
            row.cells[1].width = Inches(2.0)
        
        # Table header
        hdr_cells = table.rows[0].cells
        hdr_cells[0].text = 'METRIC'
        hdr_cells[1].text = 'VALUE'
        for cell in hdr_cells:
            for paragraph in cell.paragraphs:
                paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
                for run in paragraph.runs:
                    run.font.bold = True
                    run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)  # White
            cell.paragraphs[0].runs[0].font.size = Pt(11)
            shading_elm = OxmlElement('w:shd')
            shading_elm.set(qn('w:fill'), '2A548A')  # Dark blue
            cell._tc.get_or_add_tcPr().append(shading_elm)
        
        # Summary data rows
        metrics = [
            ("Total Questions", str(summary.get('total_questions', 0))),
            ("Answers Attempted", str(summary.get('total_answers', 0))),
            ("Total Marks Available", str(summary.get('total_marks', 0))),
            ("Marks Obtained", str(summary.get('marks_awarded', 0))),
            ("Percentage Score", f"{summary.get('percentage', 0):.2f}%"),
            ("Overall Grade", summary.get('grade', 'N/A'))
        ]
        
        for i, (metric, value) in enumerate(metrics, start=1):
            row_cells = table.rows[i].cells
            row_cells[0].text = metric
            row_cells[1].text = value
            
            # Center align all cells
            for cell in row_cells:
                for paragraph in cell.paragraphs:
                    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            
            # Highlight important cells
            if metric == "Percentage Score":
                row_cells[1].paragraphs[0].runs[0].font.bold = True
                row_cells[1].paragraphs[0].runs[0].font.color.rgb = RGBColor(0x00, 0x66, 0x33)  # Dark green
            elif metric == "Overall Grade":
                row_cells[1].paragraphs[0].runs[0].font.bold = True
                row_cells[1].paragraphs[0].runs[0].font.color.rgb = RGBColor(0xD4, 0xAF, 0x37)  # Gold
            
            # Set cell borders
            set_cell_border(
                row_cells[0],
                top={"val": "single", "sz": 6, "color": "#D3D3D3"},
                bottom={"val": "single", "sz": 6, "color": "#D3D3D3"},
                start={"val": "single", "sz": 6, "color": "#D3D3D3"},
                end={"val": "single", "sz": 6, "color": "#D3D3D3"}
            )
            set_cell_border(
                row_cells[1],
                top={"val": "single", "sz": 6, "color": "#D3D3D3"},
                bottom={"val": "single", "sz": 6, "color": "#D3D3D3"},
                start={"val": "single", "sz": 6, "color": "#D3D3D3"},
                end={"val": "single", "sz": 6, "color": "#D3D3D3"}
            )
        
        # Add spacing after table
        doc.add_paragraph("\n")
        
        # Add performance comment
        percentage = summary.get('percentage', 0)
        if percentage >= 75:
            performance = "Excellent Performance"
            color = RGBColor(0x00, 0x66, 0x33)  # Dark green
        elif percentage >= 50:
            performance = "Good Performance"
            color = RGBColor(0x22, 0x8B, 0x22)  # Forest green
        elif percentage >= 35:
            performance = "Average Performance"
            color = RGBColor(0xFF, 0x8C, 0x00)  # Dark orange
        else:
            performance = "Needs Improvement"
            color = RGBColor(0xCD, 0x5C, 0x5C)  # Indian red
        
        performance_para = doc.add_paragraph()
        performance_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        performance_run = performance_para.add_run(f"\n{performance}\n")
        performance_run.font.size = Pt(14)
        performance_run.font.bold = True
        performance_run.font.color.rgb = color
        
        # Add page break before detailed evaluation
        doc.add_page_break()
        
        # Detailed Evaluation section
        eval_heading = doc.add_heading('Detailed Question Evaluation', level=1)
        eval_heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
        eval_heading.runs[0].font.color.rgb = RGBColor(0x2A, 0x54, 0x8A)
        
        evaluation_text = evaluation_data.get('evaluation_text', 'No evaluation text available')
        
        # Process evaluation text
        current_question = None
        question_count = 0
        
        for line in evaluation_text.split('\n'):
            line = line.strip()
            if not line:
                continue
                
            if line.startswith('**Question '):
                question_count += 1
                if current_question:
                    # Add space between questions
                    doc.add_paragraph("\n", style='Normal')
                
                current_question = line.replace('**', '').strip()
                
                # Add question number with decorative bullet
                question_para = doc.add_paragraph(style='Normal')
                question_para.paragraph_format.space_before = Pt(12)
                question_para.paragraph_format.space_after = Pt(6)
                
                # Add decorative bullet
                bullet_run = question_para.add_run("◆ ")
                bullet_run.font.color.rgb = RGBColor(0x44, 0x72, 0xC4)  # Medium blue
                bullet_run.font.size = Pt(14)
                
                # Add question text
                question_run = question_para.add_run(current_question)
                question_run.font.size = Pt(12)
                question_run.font.bold = True
                question_run.font.color.rgb = RGBColor(0x2A, 0x54, 0x8A)  # Dark blue
                
            elif line.startswith('**Student\'s Answer:**'):
                answer = line.replace('**Student\'s Answer:**', '').strip()
                
                # Add student answer section
                answer_para = doc.add_paragraph(style='Normal')
                answer_para.paragraph_format.left_indent = Inches(0.5)
                answer_para.paragraph_format.space_after = Pt(6)
                
                # Add label
                label_run = answer_para.add_run("Student's Answer:\n")
                label_run.font.size = Pt(11)
                label_run.font.bold = True
                label_run.font.color.rgb = RGBColor(0x44, 0x72, 0xC4)  # Medium blue
                
                # Add answer text
                answer_run = answer_para.add_run(answer)
                answer_run.font.size = Pt(11)
                answer_run.font.italic = True
                
            elif line.startswith('**Marks Scored:**'):
                marks = line.replace('**Marks Scored:**', '').strip()
                
                # Add marks section
                marks_para = doc.add_paragraph(style='Normal')
                marks_para.paragraph_format.left_indent = Inches(0.5)
                marks_para.paragraph_format.space_after = Pt(6)
                
                # Add label
                label_run = marks_para.add_run("Marks Awarded: ")
                label_run.font.size = Pt(11)
                label_run.font.bold = True
                label_run.font.color.rgb = RGBColor(0x44, 0x72, 0xC4)  # Medium blue
                
                # Add marks value
                marks_run = marks_para.add_run(marks)
                marks_run.font.size = Pt(11)
                marks_run.font.bold = True
                marks_run.font.color.rgb = RGBColor(0x00, 0x66, 0x33)  # Dark green
                
            elif line.startswith('**Feedback:**'):
                feedback = line.replace('**Feedback:**', '').strip()
                
                # Add feedback section
                feedback_para = doc.add_paragraph(style='Normal')
                feedback_para.paragraph_format.left_indent = Inches(0.5)
                feedback_para.paragraph_format.space_after = Pt(12)
                
                # Add label
                label_run = feedback_para.add_run("Feedback:\n")
                label_run.font.size = Pt(11)
                label_run.font.bold = True
                label_run.font.color.rgb = RGBColor(0x44, 0x72, 0xC4)  # Medium blue
                
                # Add feedback text
                feedback_run = feedback_para.add_run(feedback)
                feedback_run.font.size = Pt(11)
                
                # Add horizontal line after each question's feedback
                doc.add_paragraph("\n")
                hline = doc.add_paragraph()
                hline_run = hline.add_run("―" * 50)
                hline_run.font.color.rgb = RGBColor(0xDD, 0xDD, 0xDD)  # Light gray
                hline.alignment = WD_ALIGN_PARAGRAPH.CENTER
                
            elif current_question and not any(line.startswith(x) for x in ['**Student', '**Marks', '**Feedback']):
                # Additional lines for the current section
                last_paragraph = doc.paragraphs[-1]
                last_paragraph.add_run(" " + line)
        
        # Add final page break
        doc.add_page_break()
        
        # Add conclusion section
        conclusion = doc.add_heading('Conclusion', level=1)
        conclusion.alignment = WD_ALIGN_PARAGRAPH.CENTER
        conclusion.runs[0].font.color.rgb = RGBColor(0x2A, 0x54, 0x8A)
        
        # Add general feedback based on performance
        conclusion_para = doc.add_paragraph(style='Normal')
        conclusion_para.paragraph_format.space_before = Pt(12)
        conclusion_para.paragraph_format.space_after = Pt(6)
        
        if percentage >= 75:
            feedback_text = (
                "The student has demonstrated excellent understanding of the subject matter. "
                "Answers were comprehensive, well-structured, and showed deep insight. "
                "This performance indicates mastery of the material."
            )
        elif percentage >= 50:
            feedback_text = (
                "The student has shown good understanding of most concepts. "
                "While there are areas of strength, some topics could benefit from "
                "additional review and practice to reach full mastery."
            )
        elif percentage >= 35:
            feedback_text = (
                "The student has demonstrated basic understanding but needs to focus on "
                "key concepts to improve performance. Regular practice and review of "
                "fundamentals would be beneficial."
            )
        else:
            feedback_text = (
                "The student needs significant improvement in understanding the subject matter. "
                "Focus on foundational concepts and seek additional help or resources. "
                "With dedicated effort, substantial improvement is possible."
            )
        
        conclusion_para.add_run(feedback_text).font.size = Pt(11)
        
        # Add recommendations
        recommendations = doc.add_heading('Recommendations', level=2)
        recommendations.runs[0].font.color.rgb = RGBColor(0x44, 0x72, 0xC4)
        
        rec_para = doc.add_paragraph(style='List Bullet')
        rec_para.paragraph_format.left_indent = Inches(0.25)
        rec_para.paragraph_format.space_after = Pt(6)
        rec_para.add_run("Review incorrect answers and understand the correct solutions").font.size = Pt(11)
        
        rec_para = doc.add_paragraph(style='List Bullet')
        rec_para.paragraph_format.left_indent = Inches(0.25)
        rec_para.paragraph_format.space_after = Pt(6)
        rec_para.add_run("Practice similar questions to reinforce understanding").font.size = Pt(11)
        
        rec_para = doc.add_paragraph(style='List Bullet')
        rec_para.paragraph_format.left_indent = Inches(0.25)
        rec_para.paragraph_format.space_after = Pt(6)
        rec_para.add_run("Seek clarification on any unclear concepts from instructors").font.size = Pt(11)
        
        # Add note about evaluation method
        method_note = doc.add_paragraph()
        method_note.paragraph_format.space_before = Pt(12)
        method_note.alignment = WD_ALIGN_PARAGRAPH.CENTER
        method_text = "Note: This evaluation was performed "
        if evaluation_data.get('summary', {}).get('answer_key_used', False):
            method_text += "using the provided answer key as reference."
        else:
            method_text += "using automated assessment without an answer key."
        method_run = method_note.add_run(method_text)
        method_run.font.size = Pt(10)
        method_run.font.italic = True
        method_run.font.color.rgb = RGBColor(0x70, 0x70, 0x70)
        
        # Footer
        footer = doc.sections[0].footer
        footer_para = footer.paragraphs[0]
        footer_para.text = "\nEvaluation generated by Automated Exam Evaluation System | Confidential"
        footer_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        footer_para.runs[0].font.size = Pt(9)
        footer_para.runs[0].font.color.rgb = RGBColor(0x70, 0x70, 0x70)
        
        # Save document
        doc_path = os.path.join(app.config['PROCESSED_FOLDER'], filename)
        doc.save(doc_path)
        return doc_path
    except Exception as e:
        logger.error(f"Error creating Word report: {str(e)}")
        return None

@app.route('/')
def home():
    """Main entry point that shows the teacher form"""
    return render_template('main.html')



@app.route('/submit', methods=['POST'])
def submit_form():
    """Handle form submission from main.html and redirect to index.html"""
    # Get form data (you can process/store this data if needed)
    form_data = {
        'course_name': request.form.get('course-name'),
        'faculty_name': request.form.get('faculty-name'),
        'students_count': request.form.get('students-count'),
        'course_code': request.form.get('course-code'),
        'semester': request.form.get('semester'),
        'year': request.form.get('year'),
        'department': request.form.get('department'),
        'description': request.form.get('description'),
        'teaching_method': request.form.get('teaching-method')
    }
    
    # Here you could store the form data in a database if needed
    logger.info(f"Form submitted with data: {form_data}")
    
    # Redirect to index.html
    return redirect(url_for('index'))

@app.route('/index')
def index():
    for folder in [app.config['UPLOAD_FOLDER'], app.config['PROCESSED_FOLDER']]:
        for filename in os.listdir(folder):
            file_path = os.path.join(folder, filename)
            try:
                if os.path.isfile(file_path):
                    os.unlink(file_path)
            except Exception as e:
                logger.error(f"Error deleting file {file_path}: {e}")
    
    return render_template('index.html', now=datetime.now())

@app.route('/upload_question_paper', methods=['POST'])
def upload_question_paper():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file selected'})
    
    file = request.files['file']
    if not (file and allowed_file(file.filename)):
        return jsonify({'success': False, 'message': 'Invalid file format'})
    
    filename = secure_filename('question_paper.pdf')
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(file_path)
    
    return jsonify({'success': True, 'message': 'Question paper uploaded successfully'})

@app.route('/upload_answer_sheet', methods=['POST'])
def upload_answer_sheet():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file selected'})
    
    file = request.files['file']
    if not (file and allowed_file(file.filename)):
        return jsonify({'success': False, 'message': 'Invalid file format'})
    
    filename = secure_filename('answer_sheet.pdf')
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(file_path)
    
    return jsonify({'success': True, 'message': 'Answer sheet uploaded successfully'})

@app.route('/upload_answer_key', methods=['POST'])
def upload_answer_key():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file selected'})
    
    file = request.files['file']
    if not (file and allowed_file(file.filename)):
        return jsonify({'success': False, 'message': 'Invalid file format'})
    
    filename = secure_filename('answer_key.pdf')
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(file_path)
    
    return jsonify({'success': True, 'message': 'Answer key uploaded successfully'})

@app.route('/process_ocr', methods=['POST'])
def process_ocr():
    try:
        qp_path = os.path.join(app.config['UPLOAD_FOLDER'], 'question_paper.pdf')
        as_path = os.path.join(app.config['UPLOAD_FOLDER'], 'answer_sheet.pdf')
        ak_path = os.path.join(app.config['UPLOAD_FOLDER'], 'answer_key.pdf')
        
        if not os.path.exists(qp_path):
            return jsonify({'success': False, 'message': 'Question paper not found'})
        if not os.path.exists(as_path):
            return jsonify({'success': False, 'message': 'Answer sheet not found'})

        # Check if answer key was provided
        answer_key_path = ak_path if os.path.exists(ak_path) else None
        
        evaluation_data = process_files_with_gemini(qp_path, as_path, answer_key_path)
        if not evaluation_data:
            return jsonify({'success': False, 'message': 'Failed to evaluate answers'})
        
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        doc_filename = f"evaluation_report_{timestamp}.docx"
        doc_path = create_word_report(evaluation_data, doc_filename)
        
        if not doc_path:
            return jsonify({'success': False, 'message': 'Failed to generate report'})
        
        return jsonify({
            'success': True,
            'doc_file': doc_filename,
            'summary': evaluation_data.get('summary', {})
        })
    except Exception as e:
        logger.error(f"Processing error: {str(e)}")
        return jsonify({'success': False, 'message': f'Processing failed: {str(e)}'})

@app.route('/results')
def results():
    doc_file = request.args.get('doc_file')
    summary = request.args.get('summary')
    
    if not doc_file:
        return redirect(url_for('index'))
    
    try:
        summary_data = json.loads(summary) if summary else None
    except json.JSONDecodeError:
        summary_data = None
    
    return render_template('results.html', 
                         doc_file=doc_file,
                         summary=summary_data,
                         now=datetime.now())

@app.route('/download/<filename>')
def download_file(filename):
    try:
        return send_from_directory(
            app.config['PROCESSED_FOLDER'],
            filename,
            as_attachment=True
        )
    except FileNotFoundError:
        return "File not found", 404

if __name__ == '__main__':
    app.run(debug=True, port=5001)