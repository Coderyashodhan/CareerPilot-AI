# CareerOS AI

CareerOS AI is a full-stack SaaS-style career preparation app for students and early-career candidates. It uses React + Vite + Tailwind CSS on the frontend and Flask + SQLite on the backend. Resume analysis runs locally with `pdfplumber` and `PyPDF2`; no paid APIs are required.

## Folder Structure

```text
CareerOS/
  backend/
    app.py                  Flask REST API
    db.py                   SQLite connection and serializers
    requirements.txt        Python dependencies
    schema.sql              SQLite schema, constraints, indexes
    services/
      resume_analyzer.py    PDF extraction, parsing, ATS scoring
      roadmap_engine.py     Role-based roadmap generator
      task_engine.py        Daily task generation and streak stats
      interview_engine.py   Question bank and answer scoring
  public/
  src/
    App.jsx                 Landing page and functional app workspace
    App.css                 Responsive product styles
    index.css               Tailwind import and global styles
    main.jsx                React entry
    services/api.js         Frontend API client
  package.json
  vite.config.js
```

Runtime files are created under `backend/storage/` and are ignored by Git.

## Database Schema

SQLite tables are defined in `backend/schema.sql`:

- `users`: profile fields, skills JSON, target role, portfolio links
- `resumes`: uploaded PDF metadata, extracted text, parsed content JSON, ATS results
- `roadmaps`: target role, current skills JSON, experience level, stages JSON
- `tasks`: roadmap/manual tasks, due dates, completion timestamps
- `interviews`: question type, question, answer, score, feedback JSON
- `applications`: company, role, date applied, status

The schema includes foreign keys, indexes, score checks, status checks, and experience-level checks.

## API Routes

```text
GET    /api/health
GET    /api/profile
POST   /api/profile
PUT    /api/profile
DELETE /api/profile

POST   /api/resume/upload
POST   /api/resume/analyze
GET    /api/resume/latest

POST   /api/roadmap/generate
GET    /api/roadmap/latest

GET    /api/tasks
POST   /api/tasks
POST   /api/tasks/generate
POST   /api/tasks/complete
POST   /api/tasks/<task_id>/complete

POST   /api/interview/start
POST   /api/interview/answer
GET    /api/interview/history

GET    /api/applications
POST   /api/applications
PUT    /api/applications/<application_id>
DELETE /api/applications/<application_id>
GET    /api/applications/analytics

GET    /api/dashboard
```

## Environment Variables

Frontend:

```text
VITE_API_URL=http://localhost:5000
```

Backend:

```text
PORT=5000
FLASK_DEBUG=1
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

## Installation

Frontend:

```powershell
npm install
```

Backend:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

## Run Locally

Start the Flask API:

```powershell
.venv\Scripts\python.exe backend\app.py
```

Start the React app in a second terminal:

```powershell
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`.

## Verification

```powershell
npm run build
npm run lint
.venv\Scripts\python.exe -m py_compile backend\app.py backend\db.py backend\services\resume_analyzer.py backend\services\roadmap_engine.py backend\services\task_engine.py backend\services\interview_engine.py
```

Optional backend smoke test:

```powershell
.venv\Scripts\python.exe -c "import sys; sys.path.insert(0, 'backend'); import app as career; c=career.app.test_client(); print(c.get('/api/health').json); print(c.get('/api/dashboard').status_code)"
```

## Deployment

Frontend:

1. Set `VITE_API_URL` to your deployed backend URL.
2. Run `npm run build`.
3. Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or any static host.

Backend:

1. Use Python 3.11+.
2. Install `backend/requirements.txt`.
3. Set `PORT`, `FLASK_DEBUG=0`, and `ALLOWED_ORIGINS` to your frontend domain.
4. Run with a WSGI server such as Gunicorn on Linux:

```bash
gunicorn -w 2 -b 0.0.0.0:$PORT backend.app:app
```

For Windows development, use `.venv\Scripts\python.exe backend\app.py`.

## Notes

- Resume parsing works best with text-based PDFs. Scanned image resumes need OCR, which is not included.
- The app currently uses a single local user (`id = 1`) and does not include authentication.
- The landing page preview/testimonials are illustrative; the dashboard workspace is API-backed and persistent.
