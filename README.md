# JobPilot — Autonomous Job Application Agent

> Upload your resume, paste a job URL, and receive a tailored resume + cover letter powered by AI.

---

## Prerequisites

- Node.js 18+
- Python 3.11+
- An OpenAI API key (GPT-4o-mini access)

---

## Backend Setup

```bash
# From project root
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Install Playwright browsers (for job scraping)
playwright install chromium

# Create .env file
cp ../.env.example .env
# Edit .env and add your OPENAI_API_KEY

# Start the API server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.  
On first run, the SQLite database is created and seeded with **5 demo applications**.

---

## Frontend Setup

```bash
# From project root
cd frontend

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Install dependencies
npm install

# Start development server
npm run dev
```

The dashboard will be available at `http://localhost:3000`.

---

## Environment Variables

| Variable | Location | Required | Description |
|---|---|---|---|
| `OPENAI_API_KEY` | `backend/.env` | ✅ | OpenAI key for GPT-4o-mini + embeddings |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | ✅ | FastAPI base URL |
| `DATABASE_URL` | `backend/.env` | Optional | SQLite path (defaults to `./data/applications.db`) |

---

## Architecture

```
job application agent/
├── frontend/           # Next.js 14 App Router
│   ├── app/
│   │   ├── apply/      # 3-step wizard
│   │   ├── dashboard/  # Stats + applications table
│   │   └── layout.tsx  # Sidebar + toast provider
│   ├── components/     # Button, Badge, Modal, etc.
│   └── lib/api.ts      # Typed API helpers
│
└── backend/            # FastAPI
    ├── main.py         # Routes + startup
    ├── utils/
    │   ├── resume_parser.py   # PyMuPDF → chunks
    │   └── job_scraper.py     # Playwright + GPT extraction
    ├── agents/
    │   ├── vector_store.py    # FAISS + OpenAI embeddings
    │   └── tailoring_agent.py # LangChain ReAct agent
    ├── services/
    │   ├── pdf_generator.py   # ReportLab PDFs
    │   └── tracker.py         # SQLAlchemy CRUD
    └── routers/
        └── tracker_router.py  # /api/applications endpoints
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/upload-resume` | Upload PDF, parse, embed |
| `POST` | `/api/scrape` | Scrape job posting URL |
| `POST` | `/api/generate` | Run agent, generate PDFs |
| `GET` | `/api/download/{file}` | Stream generated PDF |
| `GET` | `/api/applications` | List all applications |
| `PATCH` | `/api/applications/{id}` | Update status |
| `DELETE` | `/api/applications/{id}` | Delete application |
