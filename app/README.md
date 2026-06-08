# PaperGrade — Frontend (`/app`)

Next.js 16 frontend for the PaperGrade AI grading platform.

## Tech Stack
- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4
- **Auth:** Supabase Auth + Clerk
- **Database Clients:** Supabase JS + Firebase
- **Payments:** Razorpay
- **AI:** Google Gemini API

## Getting Started

```bash
npm install
cp .env.example .env.local   # Fill in your environment variables
npm run dev                  # → http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |

## Environment Variables

See the root [README.md](../README.md#3-environment-variables) for the full list of required variables.

## Project Structure

```
app/
├── app/                  # Next.js App Router pages
│   ├── page.tsx          # Landing page
│   ├── layout.tsx        # Root layout
│   ├── dashboard/        # Teacher dashboard
│   ├── entrance/         # Single evaluation mode
│   ├── school/           # School batch mode
│   ├── college/          # College batch mode
│   ├── admin/            # Admin panel
│   ├── components/       # Shared components
│   └── api/              # API route handlers
├── lib/                  # Firebase, Supabase, types, prompts
├── context/              # React context providers
├── utils/                # Utility functions
└── scripts/              # Dev utility scripts
```

For full documentation, see the [root README](../README.md).
