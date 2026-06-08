"""
Pariksh Yantra - Python Evaluation Server

Flask-based HTTP API server that:
1. Downloads question papers, answer keys, and answer sheets from Supabase
2. Runs detailed Gemini AI evaluation using the existing evaluation logic
3. Generates DOCX/PDF evaluation reports
4. Uploads PDF reports to Supabase
5. Updates Firestore with evaluation results

Endpoints:
    GET  /health          - Health check
    GET  /status          - Current evaluation status
    POST /evaluate        - Evaluate all pending exams
    POST /evaluate/<id>   - Evaluate specific exam
"""

import os
import sys
import time
import threading
from datetime import datetime
from flask import Flask, jsonify, request

# Add current directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from firebase_config import (
    db, SUPABASE_BUCKET, DOWNLOADS_DIR,
    download_file_from_supabase, upload_file_to_supabase,
    get_exams_to_evaluate, get_sheets_for_exam,
    update_sheet_status, update_exam_status, check_remaining_unevaluated_sheets
)

# Import evaluation functions
import evaluator

app = Flask(__name__)

# Global state
is_evaluating = False
current_exam_id = None
evaluation_stats = {
    'last_run': None,
    'exams_processed': 0,
    'sheets_evaluated': 0,
    'errors': 0
}


def download_exam_files(exam: dict, exam_dir: str) -> tuple:
    """Download question paper and answer key for an exam."""
    question_paper = None
    answer_key = None
    
    # Download question paper
    if exam.get('question_paper'):
        qp_name = exam.get('question_paper_name', 'question_paper.pdf')
        qp_path = os.path.join(exam_dir, f"question_paper_{qp_name}")
        if download_file_from_supabase(exam['question_paper'], qp_path):
            question_paper = qp_path
    
    # Download answer key
    if exam.get('answer_key'):
        ak_path = os.path.join(exam_dir, 'answer_key.pdf')
        if download_file_from_supabase(exam['answer_key'], ak_path):
            answer_key = ak_path
    
    return question_paper, answer_key


def download_answer_sheet(sheet: dict, sheets_dir: str) -> str | None:
    """Download an answer sheet from Supabase."""
    filename = sheet.get('filename', f"{sheet['id']}.pdf")
    sheet_path = os.path.join(sheets_dir, filename)
    
    if download_file_from_supabase(sheet['answer_sheet_url'], sheet_path):
        return sheet_path
    return None


def process_exam(exam: dict) -> tuple:
    """Process all unevaluated sheets for an exam."""
    global current_exam_id, evaluation_stats
    
    exam_id = exam['id']
    current_exam_id = exam_id
    
    print(f"\n{'='*60}")
    print(f"📋 Processing Exam: {exam_id}")
    print(f"   Subject: {exam.get('subject', 'N/A')}")
    print(f"{'='*60}")
    
    # Create exam directory
    exam_dir = os.path.join(DOWNLOADS_DIR, exam_id)
    sheets_dir = os.path.join(exam_dir, 'sheets')
    output_dir = os.path.join(exam_dir, 'Output')
    os.makedirs(sheets_dir, exist_ok=True)
    os.makedirs(output_dir, exist_ok=True)
    
    # Check for question paper
    if not exam.get('question_paper'):
        print("⚠️ No question paper found. Skipping exam.")
        return 0, 0
    
    # Download exam files
    print("📥 Downloading exam files...")
    question_paper, answer_key = download_exam_files(exam, exam_dir)
    
    if not question_paper:
        print("❌ Failed to download question paper. Skipping exam.")
        return 0, 0
    
    # Fetch unevaluated sheets
    sheets = get_sheets_for_exam(exam_id)
    print(f"📄 Found {len(sheets)} unevaluated sheets")
    
    if not sheets:
        print("ℹ️ No sheets to evaluate.")
        return 0, 0
    
    processed = 0
    failed = 0
    
    for i, sheet in enumerate(sheets, 1):
        sheet_id = sheet['id']
        filename = sheet.get('filename', sheet_id)
        
        print(f"\n--- [{i}/{len(sheets)}] Evaluating: {filename} ---")
        
        try:
            # Download answer sheet
            sheet_path = download_answer_sheet(sheet, sheets_dir)
            if not sheet_path:
                print("❌ Failed to download answer sheet.")
                failed += 1
                evaluation_stats['errors'] += 1
                continue
            
            # Extract student name from filename
            student_name = evaluator.extract_student_name(os.path.basename(sheet_path))
            
            # Generate full evaluation report
            print("🤖 Running Gemini AI evaluation...")
            start_time = time.time()
            
            evaluation_data = evaluator.generate_full_evaluation_report(
                question_paper,
                sheet_path,
                answer_key,
                student_name
            )
            
            eval_time = time.time() - start_time
            print(f"⏱️ Evaluation completed in {eval_time:.1f}s")
            
            if "error" in evaluation_data:
                print(f"❌ Evaluation error: {evaluation_data['error']}")
                failed += 1
                evaluation_stats['errors'] += 1
                continue
            
            # Generate DOCX report
            output_filename = os.path.splitext(os.path.basename(sheet_path))[0] + "_evaluation.docx"
            docx_path = os.path.join(output_dir, output_filename)
            
            print("📝 Generating DOCX report...")
            evaluator.generate_report_docx(evaluation_data, docx_path)
            
            # Convert to PDF
            pdf_path = docx_path.replace('.docx', '.pdf')
            try:
                print("📄 Converting to PDF...")
                evaluator.docx_to_pdf(docx_path, pdf_path)
            except Exception as pdf_error:
                print(f"⚠️ PDF conversion failed: {pdf_error}")
                # Continue without PDF, we'll upload the DOCX instead
                pdf_path = docx_path
            
            # Upload report to Supabase
            storage_path = f"{exam_id}/evaluated_reports/{sheet_id}_report.pdf"
            report_url = upload_file_to_supabase(pdf_path, storage_path)
            
            if not report_url:
                print("❌ Failed to upload report.")
                failed += 1
                evaluation_stats['errors'] += 1
                continue
            
            # Extract scores from evaluation data
            summary = evaluation_data.get('summary', {})
            score = summary.get('marks_obtained', 0)
            max_score = summary.get('total_marks', 100)
            feedback = summary.get('comment', 'Evaluation complete.')
            
            # Update Firestore
            update_sheet_status(sheet_id, report_url, score, max_score, feedback)
            
            processed += 1
            evaluation_stats['sheets_evaluated'] += 1
            
            print(f"✅ Score: {score}/{max_score}")
            
        except Exception as e:
            print(f"❌ Error processing sheet: {e}")
            failed += 1
            evaluation_stats['errors'] += 1
    
    # Check if all sheets are evaluated
    remaining = check_remaining_unevaluated_sheets(exam_id)
    if remaining == 0:
        update_exam_status(exam_id, 'evaluated')
        print(f"\n🎉 Exam {exam_id} marked as EVALUATED")
    else:
        print(f"\n⚠️ Exam {exam_id} has {remaining} remaining unevaluated sheets")
    
    current_exam_id = None
    return processed, failed


def run_evaluation(specific_exam_id: str = None):
    """Run evaluation for all pending exams or a specific exam."""
    global is_evaluating, evaluation_stats
    
    if is_evaluating:
        return {'error': 'Evaluation already in progress'}
    
    is_evaluating = True
    evaluation_stats['last_run'] = datetime.now().isoformat()
    
    try:
        exams = get_exams_to_evaluate(specific_exam_id)
        print(f"\n🚀 Starting evaluation run: {len(exams)} exam(s)")
        
        total_sheets = 0
        total_failed = 0
        
        for exam in exams:
            processed, failed = process_exam(exam)
            total_sheets += processed
            total_failed += failed
            evaluation_stats['exams_processed'] += 1
        
        result = {
            'exams_processed': len(exams),
            'sheets_evaluated': total_sheets,
            'failed': total_failed
        }
        
        print(f"\n✨ Evaluation complete!")
        print(f"   Exams: {len(exams)}, Sheets: {total_sheets}, Failed: {total_failed}")
        
        return result
        
    finally:
        is_evaluating = False


# ============================================================
# HTTP ENDPOINTS
# ============================================================

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'service': 'pariksh-yantra-evaluation'
    })


@app.route('/status', methods=['GET'])
def status():
    """Get current evaluation status."""
    return jsonify({
        'is_evaluating': is_evaluating,
        'current_exam_id': current_exam_id,
        'stats': evaluation_stats
    })


@app.route('/evaluate', methods=['POST'])
def evaluate_all():
    """Trigger evaluation for all pending exams."""
    if is_evaluating:
        return jsonify({
            'error': 'Evaluation already in progress',
            'current_exam_id': current_exam_id
        }), 409
    
    # Run in background thread
    threading.Thread(target=run_evaluation).start()
    
    return jsonify({
        'message': 'Evaluation started',
        'status': 'running'
    })


@app.route('/evaluate/<exam_id>', methods=['POST'])
def evaluate_exam(exam_id: str):
    """Trigger evaluation for a specific exam."""
    if is_evaluating:
        return jsonify({
            'error': 'Evaluation already in progress',
            'current_exam_id': current_exam_id
        }), 409
    
    # Run in background thread
    threading.Thread(target=run_evaluation, args=(exam_id,)).start()
    
    return jsonify({
        'message': 'Evaluation started',
        'exam_id': exam_id,
        'status': 'running'
    })


@app.route('/exams/pending', methods=['GET'])
def pending_exams():
    """Get list of pending exams."""
    exams = get_exams_to_evaluate()
    return jsonify({
        'count': len(exams),
        'exams': [{'id': e['id'], 'subject': e.get('subject', 'N/A')} for e in exams]
    })


@app.route('/evaluate-direct', methods=['POST'])
def evaluate_direct():
    """Direct evaluation endpoint for frontend Mode D.
    
    Accepts URLs for question paper, answer key, and student answer sheet.
    Downloads files, runs evaluation, generates PDF report, and returns URL.
    """
    global is_evaluating
    
    try:
        import sys
        data = request.json
        task_id = data.get('taskId')
        qp_url = data.get('questionPaperUrl')
        ak_url = data.get('answerKeyUrl')
        student_url = data.get('studentAnswerUrl')
        user_id = data.get('userId', 'anonymous')
        
        if not all([task_id, qp_url, ak_url, student_url]):
            print("ERROR: Missing required parameters", flush=True)
            return jsonify({'error': 'Missing required parameters'}), 400
        
        print(f"\n{'='*60}", flush=True)
        print(f"📋 Direct Evaluation - Task: {task_id}", flush=True)
        print(f"   QP: {qp_url[:60]}...", flush=True)
        print(f"   AK: {ak_url[:60]}...", flush=True)
        print(f"   Student: {student_url[:60]}...", flush=True)
        print(f"{'='*60}", flush=True)
        
        # Create task directory
        task_dir = os.path.join(DOWNLOADS_DIR, task_id)
        output_dir = os.path.join(task_dir, 'Output')
        os.makedirs(task_dir, exist_ok=True)
        os.makedirs(output_dir, exist_ok=True)
        
        # Define file paths
        qp_path = os.path.join(task_dir, 'question_paper.pdf')
        ak_path = os.path.join(task_dir, 'answer_key.pdf')
        student_path = os.path.join(task_dir, 'student_answer.pdf')
        
        # Download files
        print("📥 Downloading files...")
        qp_ok = download_file_from_supabase(qp_url, qp_path)
        ak_ok = download_file_from_supabase(ak_url, ak_path)
        student_ok = download_file_from_supabase(student_url, student_path)
        
        if not all([qp_ok, ak_ok, student_ok]):
            return jsonify({'error': 'Failed to download files'}), 500
        
        # Run evaluation
        print("🤖 Running Gemini AI evaluation...")
        start_time = time.time()
        
        student_name = f"Student_{task_id[:8]}"
        evaluation_data = evaluator.generate_full_evaluation_report(
            qp_path,
            student_path,
            ak_path,
            student_name
        )
        
        eval_time = time.time() - start_time
        print(f"⏱️ Evaluation completed in {eval_time:.1f}s")
        
        if "error" in evaluation_data:
            print(f"❌ Evaluation error: {evaluation_data['error']}")
            return jsonify({'error': evaluation_data['error']}), 500
        
        # Generate DOCX report
        output_filename = f"{task_id}_evaluation.docx"
        docx_path = os.path.join(output_dir, output_filename)
        
        print("📝 Generating DOCX report...")
        evaluator.generate_report_docx(evaluation_data, docx_path)
        
        # Convert to PDF
        pdf_path = docx_path.replace('.docx', '.pdf')
        try:
            print("📄 Converting to PDF...")
            evaluator.docx_to_pdf(docx_path, pdf_path)
        except Exception as pdf_error:
            print(f"⚠️ PDF conversion failed: {pdf_error}")
            pdf_path = docx_path
        
        # Upload report to Supabase
        storage_path = f"{user_id}/evaluations/{task_id}_report.pdf"
        report_url = upload_file_to_supabase(pdf_path, storage_path)
        
        if not report_url:
            return jsonify({'error': 'Failed to upload report'}), 500
        
        # Extract scores
        summary = evaluation_data.get('summary', {})
        score = summary.get('marks_obtained', 0)
        max_score = summary.get('total_marks', 100)
        
        print(f"✅ Evaluation complete!")
        print(f"   Score: {score}/{max_score}")
        print(f"   Report: {report_url}")
        
        return jsonify({
            'status': 'success',
            'report_url': report_url,
            'pdf_url': report_url,
            'score': score,
            'max_score': max_score,
            'summary': summary
        })
        
    except Exception as e:
        print(f"❌ Direct evaluation error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# ============================================================
# MAIN
# ============================================================

if __name__ == '__main__':
    PORT = int(os.getenv('EVALUATION_PORT', 5000))
    
    print(f"""
╔═══════════════════════════════════════════════════════════╗
║   🎓 Pariksh Yantra - Python Evaluation Server            ║
╠═══════════════════════════════════════════════════════════╣
║   Endpoints:                                              ║
║     GET  /health           - Health check                 ║
║     GET  /status           - Current status               ║
║     GET  /exams/pending    - List pending exams           ║
║     POST /evaluate         - Evaluate all pending         ║
║     POST /evaluate/<id>    - Evaluate specific exam       ║
║     POST /evaluate-direct  - Direct file evaluation       ║
╚═══════════════════════════════════════════════════════════╝
    """)
    
    app.run(host='0.0.0.0', port=PORT, debug=False)

