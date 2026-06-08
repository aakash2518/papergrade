"""
Firebase and Supabase configuration for Python evaluation server.
Uses direct HTTP requests for Supabase storage to avoid complex dependencies.
"""

import os
import requests
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SERVICE_ACCOUNT_PATH = os.path.join(BASE_DIR, "..", "papergrade-17024-firebase-adminsdk-fbsvc-27d0d583f4.json")

# Initialize Firebase Admin SDK
if not firebase_admin._apps:
    cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
    firebase_admin.initialize_app(cred)

db = firestore.client()

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://msnjfmswizxrxqhydcny.supabase.co")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1zbmpmbXN3aXp4cnhxaHlkY255Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMDQ5OTAsImV4cCI6MjA4Mjc4MDk5MH0.Nm7n-1xULTknD8kJV3MI-z4tSEd-J1T7radmp19nf1k")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "uploads")

# Downloads directory
DOWNLOADS_DIR = os.path.join(BASE_DIR, "downloads")
os.makedirs(DOWNLOADS_DIR, exist_ok=True)


def extract_storage_path(url: str) -> str | None:
    """Extract the storage path from a Supabase public URL."""
    try:
        from urllib.parse import urlparse, unquote
        parsed = urlparse(url)
        # Pattern: /storage/v1/object/public/{bucket}/{path}
        path_parts = parsed.path.split("/storage/v1/object/public/")
        if len(path_parts) > 1:
            # Remove bucket name from path
            bucket_and_path = path_parts[1]
            # First part is bucket, rest is the file path
            parts = bucket_and_path.split("/", 1)
            if len(parts) > 1:
                return unquote(parts[1])
        return None
    except Exception:
        return None


def download_file_from_supabase(url: str, local_path: str) -> bool:
    """Download a file from Supabase storage to local path using direct HTTP."""
    try:
        # Ensure directory exists
        os.makedirs(os.path.dirname(local_path), exist_ok=True)
        
        # Download file directly from URL
        response = requests.get(url, timeout=120)
        response.raise_for_status()
        
        with open(local_path, 'wb') as f:
            f.write(response.content)
        
        print(f"✅ Downloaded: {local_path}")
        return True
    except Exception as e:
        print(f"❌ Download error: {e}")
        return False


def upload_file_to_supabase(local_path: str, storage_path: str) -> str | None:
    """Upload a file to Supabase storage using direct HTTP and return signed URL."""
    try:
        with open(local_path, 'rb') as f:
            file_bytes = f.read()
        
        # Supabase storage upload endpoint
        upload_url = f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{storage_path}"
        
        headers = {
            "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
            "apikey": SUPABASE_ANON_KEY,
            "Content-Type": "application/pdf",
            "x-upsert": "true"
        }
        
        response = requests.post(upload_url, headers=headers, data=file_bytes, timeout=300)
        
        if response.status_code in [200, 201]:
            # Create a signed URL (valid for 1 hour)
            signed_url_endpoint = f"{SUPABASE_URL}/storage/v1/object/sign/{SUPABASE_BUCKET}/{storage_path}"
            sign_headers = {
                "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
                "apikey": SUPABASE_ANON_KEY,
                "Content-Type": "application/json"
            }
            sign_response = requests.post(
                signed_url_endpoint, 
                headers=sign_headers, 
                json={"expiresIn": 86400},  # 24 hours
                timeout=30
            )
            
            if sign_response.status_code == 200:
                sign_data = sign_response.json()
                signed_url = f"{SUPABASE_URL}/storage/v1{sign_data.get('signedURL', '')}"
                print(f"✅ Uploaded: {storage_path}")
                return signed_url
            else:
                # Fallback to public URL
                public_url = f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_BUCKET}/{storage_path}"
                print(f"✅ Uploaded (public URL fallback): {storage_path}")
                return public_url
        else:
            print(f"❌ Upload failed: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"❌ Upload error: {e}")
        return None


def get_exams_to_evaluate(specific_exam_id: str = None) -> list:
    """Fetch exams with status 'evaluating' from Firestore."""
    try:
        query = db.collection('exams').where('exam_status', '==', 'evaluating')
        docs = query.stream()
        
        exams = []
        for doc in docs:
            exam_data = doc.to_dict()
            exam_data['id'] = doc.id
            if specific_exam_id is None or doc.id == specific_exam_id:
                exams.append(exam_data)
        
        return exams
    except Exception as e:
        print(f"❌ Error fetching exams: {e}")
        return []


def get_sheets_for_exam(exam_id: str) -> list:
    """Fetch unevaluated sheets for an exam from Firestore."""
    try:
        query = db.collection('sheets').where('exam_id', '==', exam_id).where('status', '==', 'unevaluated')
        docs = query.stream()
        
        sheets = []
        for doc in docs:
            sheet_data = doc.to_dict()
            sheet_data['id'] = doc.id
            sheets.append(sheet_data)
        
        return sheets
    except Exception as e:
        print(f"❌ Error fetching sheets: {e}")
        return []


def update_sheet_status(sheet_id: str, report_url: str, score: float, max_score: float, feedback: str):
    """Update submission status in Firestore after evaluation.
    
    Note: Uses 'exam_submissions' collection to match the frontend,
    and stores the report URL as 'evaluated_report_url' for PDF downloads.
    """
    try:
        from datetime import datetime
        db.collection('exam_submissions').document(sheet_id).update({
            'evaluated_report_url': report_url,
            'score': score,
            'maxScore': max_score,
            'feedback': feedback,
            'status': 'graded',
            'gradedAt': datetime.now().isoformat()
        })
        print(f"✅ Updated submission {sheet_id} status to 'graded'")
    except Exception as e:
        print(f"❌ Error updating sheet status: {e}")


def update_exam_status(exam_id: str, status: str):
    """Update exam status in Firestore."""
    try:
        from datetime import datetime
        db.collection('exams').document(exam_id).update({
            'exam_status': status,
            'evaluatedAt': datetime.now().isoformat()
        })
        print(f"✅ Updated exam {exam_id} status to '{status}'")
    except Exception as e:
        print(f"❌ Error updating exam status: {e}")


def check_remaining_unevaluated_sheets(exam_id: str) -> int:
    """Check how many unevaluated sheets remain for an exam."""
    try:
        query = db.collection('sheets').where('exam_id', '==', exam_id).where('status', '==', 'unevaluated')
        docs = list(query.stream())
        return len(docs)
    except Exception as e:
        print(f"❌ Error checking remaining sheets: {e}")
        return -1
