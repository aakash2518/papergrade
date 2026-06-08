<div align="center">

<img src="app/app/icon.png" alt="PaperGrade Logo" width="80" height="80" />

# PaperGrade

### AI-Powered Automated Answer Sheet Evaluation Platform

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.10+-green?style=flat-square&logo=python)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-2.0+-lightgrey?style=flat-square&logo=flask)](https://flask.palletsprojects.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-orange?style=flat-square&logo=firebase)](https://firebase.google.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-Vision_AI-4285F4?style=flat-square&logo=google)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

**Upload answer sheets → Get instant AI-graded scores and PDF reports in seconds.**

[🌐 Live Demo](https://papergrade.in) · [📖 Architecture](ARCHITECTURE.md) · [🚀 Deploy Guide](Data/VPS_DEPLOYMENT.md) · [⭐ Star on GitHub](https://github.com/aakash2518/papergrade)

</div>

---

## 📌 Table of Contents

- [What is PaperGrade?](#-what-is-papergrade)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [How It Works](#-how-it-works)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Frontend Setup](#1-frontend-setup-nextjs)
  - [Backend Setup](#2-backend-setup-python-evaluation-server)
  - [Environment Variables](#3-environment-variables)
- [Deployment](#-deployment)
- [API Reference](#-api-reference)
- [Database Schema](#-database-schema)
- [Team](#-team)
- [Acknowledgements](#-acknowledgements)

---

## 🎯 What is PaperGrade?

**PaperGrade** is a full-stack SaaS platform that automates the grading of handwritten and printed exam answer sheets using **Google Gemini Vision AI**.

**The Problem:** Teachers in India spend 5–15 minutes grading each answer sheet by hand. For a class of 60 students, that's 10+ hours of repetitive work per exam — time that should be spent teaching.

**Our Solution:** Upload your question paper and student answer sheets (PDF or image). PaperGrade's AI evaluates each sheet, assigns marks per question with detailed feedback, and delivers a professional PDF report — all in under 60 seconds per sheet.

### Who is it for?
- 👩‍🏫 **Individual Teachers** — Quick grading for classroom exams
- 🏫 **Schools & Colleges** — Bulk evaluation for entire batches
- 🏛️ **Coaching Institutes** — High-volume test series grading

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🤖 **AI-Powered Grading** | Google Gemini Vision LLM evaluates handwritten + printed answers with human-level accuracy |
| 📄 **PDF Report Generation** | Detailed, annotated PDF reports with marks per question, strengths, and improvement areas |
| 📊 **Analytics Dashboard** | Class-wide performance trends and individual student insights |
| 🔒 **Anti-Abuse Credit System** | IP + device fingerprint detection prevents free credit farming |
| 💳 **Integrated Payments** | Razorpay-powered credit purchase (Basic → Pro → Enterprise) |
| 🔄 **Real-time Updates** | Firebase Firestore provides live evaluation progress on dashboard |
| 📋 **Plagiarism Detection** | Cross-student answer comparison (Enterprise tier) |
| 🌐 **Multi-format Support** | Accepts PDF, JPG, PNG answer sheets |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | Next.js 16 (App Router) + TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Authentication** | Supabase Auth + Clerk |
| **Primary Database** | Supabase (PostgreSQL) — with RLS & Triggers |
| **Real-time Layer** | Firebase Firestore |
| **AI / OCR Engine** | Google Gemini Vision API (Flash 1.5 / Pro) |
| **Backend Server** | Python 3.10 + Flask + Gunicorn |
| **Report Generation** | python-docx → PDF conversion |
| **Payments** | Razorpay |
| **Storage** | Supabase Storage (private buckets) |
| **Frontend Hosting** | Vercel |
| **Backend Hosting** | Linux VPS (systemd service) |
| **Device Fingerprinting** | FingerprintJS |

---

## 📁 Project Structure

```
papergrade/
│
├── app/                          # Next.js Frontend Application
│   ├── app/
│   │   ├── page.tsx              # Landing page (Hero, Pricing, FAQ)
│   │   ├── layout.tsx            # Root layout with Auth + Header + Footer
│   │   ├── globals.css           # Global styles
│   │   ├── dashboard/            # Teacher dashboard
│   │   ├── entrance/             # Single-sheet upload mode
│   │   ├── school/               # School batch upload mode
│   │   ├── college/              # College batch upload mode
│   │   ├── admin/                # Admin panel
│   │   ├── onboarding/           # New user setup flow
│   │   ├── community/            # Community features
│   │   ├── about/ contact/       # Static pages
│   │   ├── privacy/ terms/       # Legal pages
│   │   ├── components/           # Shared UI components
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── LoginModal.tsx
│   │   │   └── CreditSync.tsx
│   │   └── api/                  # Next.js API Routes
│   │       ├── evaluate/         # Gemini direct evaluation
│   │       ├── evaluate-python/  # Proxy to Python VPS server
│   │       ├── upload/           # Batch file upload
│   │       ├── upload-single/    # Single file upload
│   │       ├── generate-pdf/     # PDF report generation
│   │       ├── payments/         # Razorpay integration
│   │       ├── history/          # Evaluation history
│   │       └── admin/            # Admin operations
│   ├── lib/
│   │   ├── firebase/             # Firebase client config
│   │   ├── prompts/              # Gemini AI prompt templates
│   │   ├── types/                # TypeScript type definitions
│   │   ├── firebaseAdmin.ts      # Firebase Admin SDK
│   │   └── emailAlerts.ts        # Email notification service
│   ├── context/
│   │   └── AuthContext.tsx       # Global auth state provider
│   ├── utils/supabase/           # Supabase client helpers
│   ├── scripts/                  # Dev utility scripts
│   ├── package.json
│   ├── next.config.ts
│   └── tsconfig.json
│
├── Data/                         # Python Evaluation Server (deploy to VPS)
│   ├── evaluation_server.py      # Flask HTTP server with all API routes
│   ├── evaluator.py              # Core AI evaluation logic (Gemini)
│   ├── firebase_config.py        # Supabase + Firebase configuration
│   ├── requirements.txt          # Python dependencies
│   ├── deploy.sh                 # One-command VPS deployment script
│   ├── pariksh-yantra.service    # systemd service (auto-start + restart)
│   └── VPS_DEPLOYMENT.md        # Step-by-step VPS deployment guide
│
├── supabase/
│   └── schema.sql                # Full PostgreSQL schema with triggers & RLS
│
├── firestore.rules               # Firebase security rules
├── ARCHITECTURE.md               # Detailed system architecture
└── README.md                     # You are here
```

---

## ⚙️ How It Works

```
Teacher uploads:          AI Evaluation:              Results:
┌─────────────────┐      ┌────────────────────┐      ┌─────────────────┐
│ Question Paper  │─────▶│                    │─────▶│ Score per       │
│ (PDF/Image)     │      │  Gemini Vision AI  │      │ question        │
├─────────────────┤      │                    │      ├─────────────────┤
│ Answer Key      │─────▶│  · OCR handwriting │─────▶│ Detailed        │
│ (optional)      │      │  · Semantic match  │      │ feedback        │
├─────────────────┤      │  · Auto answer-key │      ├─────────────────┤
│ Student Sheets  │─────▶│    generation      │─────▶│ PDF Report      │
│ (1 to 100s)     │      │                    │      │ Download        │
└─────────────────┘      └────────────────────┘      └─────────────────┘
        │                                                     │
        ▼                                                     ▼
  Supabase Storage                                   Supabase Storage
  (private bucket)                                   (report bucket)
```

**Evaluation Modes:**
1. **Mode A — Direct (Entrance):** Single student upload, evaluates immediately via Next.js API
2. **Mode B — Batch (School/College):** Upload entire class, Python VPS processes in background
3. **Mode C — Exam (Community):** Teacher creates exam, students upload their own sheets

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **Python** 3.10+
- **Supabase** project (free tier works)
- **Firebase** project with Firestore enabled
- **Google Gemini API** key (get from [Google AI Studio](https://aistudio.google.com/))
- **Razorpay** account (for payment integration)

---

### 1. Frontend Setup (Next.js)

```bash
# Clone the repository
git clone https://github.com/aakash2518/papergrade.git
cd papergrade/app

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Fill in your environment variables (see section below)
# Then start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### 2. Backend Setup (Python Evaluation Server)

```bash
# Navigate to the backend folder
cd Data/

# Create a Python virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the evaluation server
python evaluation_server.py
```

Server will start at `http://localhost:5000`. Test it:
```bash
curl http://localhost:5000/health
# → {"service": "pariksh-yantra-evaluation", "status": "healthy"}
```

---

### 3. Environment Variables

Create `app/.env.local` with the following:

```env
# ── Supabase ──────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# ── Firebase ──────────────────────────────────
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com

# ── Google AI ─────────────────────────────────
GOOGLE_API_KEY=your_gemini_api_key
GOOGLE_CLOUD_PROJECT=your_gcp_project_id

# ── Razorpay ──────────────────────────────────
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret

# ── Python Backend ────────────────────────────
PYTHON_EVAL_SERVER_URL=http://localhost:5000

# ── Email Alerts ──────────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

For the Python backend, create `Data/.env`:
```env
GOOGLE_API_KEY=your_gemini_api_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

### 4. Database Setup

Run the SQL schema in your Supabase SQL editor:

```bash
# In Supabase Dashboard → SQL Editor
# Copy and run the contents of:
supabase/schema.sql
```

This creates all tables, RLS policies, and database triggers automatically.

---

## ☁️ Deployment

### Frontend (Vercel)

```bash
# From the app/ directory
npm run build    # Verify build succeeds locally

# Then connect your GitHub repo to Vercel
# Add all environment variables in Vercel Dashboard → Settings → Environment Variables
```

### Backend (VPS — Linux)

See the detailed guide: [Data/VPS_DEPLOYMENT.md](Data/VPS_DEPLOYMENT.md)

```bash
# Quick summary — on your VPS:
cd /root/papergrade/Data
pip install -r requirements.txt
sudo cp pariksh-yantra.service /etc/systemd/system/
sudo systemctl enable --now pariksh-yantra
sudo systemctl status pariksh-yantra  # Should show: active (running)
```

---

## 📡 API Reference

### Python Evaluation Server (`http://your-vps:5000`)

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/health` | Server health check | None |
| `GET` | `/status` | Current evaluation status + stats | None |
| `GET` | `/exams/pending` | List all pending exams | None |
| `POST` | `/evaluate` | Evaluate all pending exams (async) | Internal |
| `POST` | `/evaluate/<exam_id>` | Evaluate specific exam (async) | Internal |
| `POST` | `/evaluate-direct` | Direct single-sheet evaluation | Internal |

#### `POST /evaluate-direct` — Request Body
```json
{
  "taskId": "uuid-string",
  "questionPaperUrl": "https://supabase.co/storage/...",
  "answerKeyUrl": "https://supabase.co/storage/...",
  "studentAnswerUrl": "https://supabase.co/storage/...",
  "userId": "user-uuid"
}
```

#### `POST /evaluate-direct` — Response
```json
{
  "status": "success",
  "report_url": "https://supabase.co/storage/.../report.pdf",
  "score": 34,
  "max_score": 50,
  "summary": {
    "marks_obtained": 34,
    "total_marks": 50,
    "comment": "Good understanding of core concepts..."
  }
}
```

---

## 🗄️ Database Schema

### Supabase (PostgreSQL)

```sql
profiles         → User credits + anti-abuse fingerprint
evaluations      → Grading jobs (status, report_data JSON, file paths)
transactions     → Razorpay payment history
```

### Firebase Firestore

```
users/{uid}              → User profile + onboarding
evaluations/{id}         → Real-time eval status (synced from Python server)
exams/{id}               → Teacher-created exam metadata
exam_submissions/{id}    → Student answer sheet submissions
transactions/{id}        → Payment logs
admins/{uid}             → Admin access list
```

---

## 👨‍💻 Developer

Built solo by **Aakash Kumar** — a passionate full-stack developer who designed, developed, and deployed every layer of this platform, from the AI evaluation engine to the frontend UI.

[![GitHub](https://img.shields.io/badge/GitHub-aakash2518-181717?style=flat-square&logo=github)](https://github.com/aakash2518)
[![Email](https://img.shields.io/badge/Email-astroisback365@gmail.com-D14836?style=flat-square&logo=gmail)](mailto:astroisback365@gmail.com)

> *"I built PaperGrade because I saw teachers spending hours on manual grading when AI could do it in seconds. This project is my solution to a real problem in Indian education."*
>  — Aakash Kumar

---

## 🏆 Acknowledgements

- **Conceived & built** during **TechSprint Hackathon 2026** by GDG on Campus, Galgotias University
- Powered by [Google Gemini Vision API](https://ai.google.dev/) — the AI backbone of the evaluation engine
- [Supabase](https://supabase.com/) for database, auth, and file storage
- [Firebase](https://firebase.google.com/) for real-time dashboard sync
- [Vercel](https://vercel.com/) for zero-config frontend deployment
- [Razorpay](https://razorpay.com/) for seamless Indian payment processing

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  Made with ❤️ for educators across India by <a href="https://github.com/aakash2518">Aakash Kumar</a>
  <br/><br/>
  <strong>PaperGrade</strong> — Less grading, more teaching.
  <br/><br/>
  If this project helped you, please consider giving it a ⭐ on <a href="https://github.com/aakash2518/papergrade">GitHub</a>!
</div>
