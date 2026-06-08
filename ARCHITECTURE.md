# 🏗️ PaperGrade — System Architecture

## Overview

PaperGrade is a **multi-tier SaaS platform** for AI-powered automated examination grading. It consists of three independently deployable layers:

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js / Vercel)                   │
│  Teacher/Student Dashboard · Upload UI · Reports · Auth (Clerk)  │
└──────────────────────────┬──────────────────────────────────────┘
                           │  REST API calls
           ┌───────────────┴───────────────┐
           │                               │
┌──────────▼──────────┐        ┌───────────▼──────────────┐
│  Supabase (BaaS)    │        │  Python Eval Server (VPS) │
│  · PostgreSQL DB    │        │  · Flask REST API         │
│  · Auth + RLS       │        │  · Gemini Vision AI       │
│  · File Storage     │        │  · DOCX/PDF Generation    │
└──────────┬──────────┘        └───────────┬──────────────┘
           │                               │
           └────────────┬──────────────────┘
                        │
              ┌─────────▼──────────┐
              │  Firebase Firestore │
              │  · Real-time sync   │
              │  · Evaluation logs  │
              └────────────────────┘
```

---

## 1. Frontend — Next.js App (`/app`)

| Aspect | Detail |
|---|---|
| **Framework** | Next.js 16 (App Router) + TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Auth** | Supabase Auth + Clerk (session management) |
| **Hosting** | Vercel |
| **Payments** | Razorpay integration |

### Key Pages & Routes
| Route | Purpose |
|---|---|
| `/` | Marketing landing page |
| `/dashboard` | Teacher dashboard — credits, history |
| `/entrance` | Upload question paper & answer sheets |
| `/school` / `/college` | Institution-specific upload modes |
| `/admin` | Admin panel (protected) |
| `/onboarding` | First-time user setup |
| `/community` | Community features |

### API Routes (`/app/api/`)
| Endpoint | Description |
|---|---|
| `POST /api/evaluate` | Trigger Gemini-powered grading (Next.js Edge) |
| `POST /api/evaluate-python` | Proxy to Python VPS evaluation server |
| `POST /api/upload` | Batch upload to Supabase storage |
| `POST /api/upload-single` | Single file upload |
| `POST /api/generate-pdf` | Generate PDF evaluation report |
| `POST /api/payments` | Razorpay payment order creation |
| `GET  /api/history` | Fetch user's evaluation history |
| `POST /api/admin` | Admin-only operations |

---

## 2. Evaluation Engine — Python Server (`/Data`)

A **Flask-based REST API** deployed on a VPS, responsible for the heavy AI work.

### Key Files
| File | Role |
|---|---|
| `evaluation_server.py` | Flask HTTP server — routes, threading |
| `evaluator.py` | Core AI logic — Gemini API, report generation |
| `firebase_config.py` | Supabase + Firebase client configuration |
| `requirements.txt` | Python dependencies |
| `pariksh-yantra.service` | systemd service definition for auto-restart |
| `deploy.sh` | One-command VPS deployment script |

### Evaluation Endpoints
| Endpoint | Description |
|---|---|
| `GET  /health` | Health check |
| `GET  /status` | Current evaluation status + stats |
| `GET  /exams/pending` | List all pending exams |
| `POST /evaluate` | Evaluate ALL pending exams (async) |
| `POST /evaluate/<id>` | Evaluate a specific exam (async) |
| `POST /evaluate-direct` | Direct single-sheet evaluation (sync) |

### Evaluation Pipeline (per sheet)
```
1. Download from Supabase Storage (PDF/Image)
       ↓
2. Send to Gemini Vision LLM
   - Question paper context
   - Answer key (or AI-generate one)
   - Student answer sheet (OCR + understanding)
       ↓
3. Receive structured JSON evaluation
   - Marks per question
   - Detailed feedback
   - Summary statistics
       ↓
4. Generate DOCX → Convert to PDF
       ↓
5. Upload PDF report to Supabase Storage
       ↓
6. Update Firestore with score + report URL
```

---

## 3. Database — Supabase (PostgreSQL)

### Tables
| Table | Purpose |
|---|---|
| `profiles` | User credit balance + anti-abuse fingerprint |
| `evaluations` | All grading jobs with status + JSON results |
| `transactions` | Razorpay payment history |

### Key Triggers
| Trigger | Action |
|---|---|
| `on_auth_user_created` | Assigns 3 free credits on signup (anti-abuse: 0 if IP/device seen before) |
| `on_evaluation_created` | Deducts 1 credit before allowing evaluation insert |

### Row Level Security (RLS)
All tables have RLS enabled. Users can **only read/write their own data**. Server-side writes use the Admin SDK, bypassing RLS.

---

## 4. Firebase Firestore (Real-time Layer)

Used alongside Supabase for real-time dashboard updates.

| Collection | Purpose |
|---|---|
| `users/{uid}` | User profile + onboarding state |
| `evaluations/{id}` | Evaluation status for real-time UI updates |
| `exams/{id}` | Exam metadata (teacher-created) |
| `exam_submissions/{id}` | Student answer submissions |
| `transactions/{id}` | Payment logs |
| `admins/{uid}` | Admin access control |

---

## 5. Data Flow

### A. New User Registration (Anti-Abuse)
```
User signs up → Frontend captures IP + FingerprintJS device ID
                    ↓
             Supabase Auth signUp() with metadata
                    ↓
        Trigger: handle_new_user() fires
                    ↓
        Is IP/Device seen before?
         YES → 0 credits (blocked free trial abuse)
         NO  → 3 free credits assigned
```

### B. Answer Sheet Grading
```
Teacher uploads QP + Answer Sheets
        ↓
Files stored in Supabase Storage
        ↓
Frontend calls POST /api/evaluate-python
        ↓
Python VPS server picks up job (background thread)
        ↓
Gemini Vision AI processes each sheet
        ↓
PDF report generated & uploaded
        ↓
Firestore updated → Dashboard shows live results
```

### C. Credit Deduction (Atomic)
```
User submits evaluation → INSERT into evaluations table
                                ↓
                    Trigger: check_credits_before_evaluation()
                                ↓
                   credits > 0? → Deduct 1, allow INSERT
                   credits = 0? → Raise exception, abort
```

---

## 6. Deployment Architecture

```
                ┌──────────────┐
                │    Vercel     │
                │  (Frontend)   │
                │  Next.js App  │
                └──────┬───────┘
                       │ HTTPS
         ┌─────────────┼─────────────┐
         │             │             │
  ┌──────▼──┐   ┌──────▼──┐  ┌──────▼──┐
  │Supabase │   │Firebase │  │  VPS    │
  │(BaaS)   │   │(Firestore│  │Flask:5000│
  └─────────┘   └─────────┘  └─────────┘
```

| Service | Provider | Purpose |
|---|---|---|
| Frontend | Vercel | Next.js hosting, edge functions |
| Database | Supabase | PostgreSQL, Auth, Storage |
| Real-time | Firebase | Firestore real-time sync |
| AI Engine | VPS (Linux) | Python + Gemini API server |
| Payments | Razorpay | Credit purchase processing |
| AI Model | Google Gemini | Vision OCR + LLM evaluation |
