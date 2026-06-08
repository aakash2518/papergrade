# Contributing to PaperGrade

Thank you for your interest in contributing to PaperGrade! 🎉

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally
3. Create a **feature branch**: `git checkout -b feature/your-feature-name`
4. Make your changes
5. **Commit** with a meaningful message (see convention below)
6. **Push** to your fork and open a **Pull Request**

## Commit Message Convention

Use the following prefixes:

```
feat:     New feature
fix:      Bug fix
docs:     Documentation only change
style:    Formatting, missing semicolons, etc. (no logic change)
refactor: Code restructuring (no feature/fix)
test:     Adding or updating tests
chore:    Build process, dependency updates
```

**Examples:**
```
feat: add bulk PDF upload for school mode
fix: resolve credit deduction race condition
docs: update VPS deployment guide
```

## Development Setup

See [README.md](README.md#-getting-started) for full setup instructions.

### Quick Start
```bash
# Frontend
cd app && npm install && npm run dev

# Backend (separate terminal)
cd Data && python -m venv venv && source venv/bin/activate
pip install -r requirements.txt && python evaluation_server.py
```

## Code Style

### TypeScript / Next.js
- Run `npm run lint` before committing
- Use TypeScript types — avoid `any`
- Follow existing component structure in `app/app/components/`

### Python
- Follow PEP 8
- Add docstrings to all public functions
- Handle exceptions explicitly — no bare `except:`

## Reporting Bugs

Open a GitHub Issue with:
- **Description** of the bug
- **Steps to reproduce**
- **Expected vs actual behavior**
- **Environment** (OS, Node version, Python version)

## Questions?

Open a GitHub Discussion or email the team at `astroisback365@gmail.com`.
