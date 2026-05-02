"""JobPilot FastAPI Backend — main application entry point."""
from __future__ import annotations

import json
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, Any

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

# ── Internal imports ──────────────────────────────────────────────────
from services.tracker import (
    init_db, seed_demo_data, SessionLocal, create_application,
    ApplicationStatus,
)
from routers.tracker_router import router as tracker_router
from routers.settings_router import router as settings_router
from routers.auth_router import router as auth_router
from routers.admin_router import router as admin_router
from utils.resume_parser import parse_resume_bytes, count_pages, ResumeParserError
from utils.job_scraper import scrape_job
from agents.vector_store import ResumeVectorStore
from agents.tailoring_agent import TailoringAgent
from services.pdf_generator import generate_resume_pdf, generate_cover_letter_pdf

# ── Config ────────────────────────────────────────────────────────────

GENERATED_DIR  = Path("data/generated")
LOG_FILE       = Path("logs/llm_calls.jsonl")
GENERATED_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE.parent.mkdir(parents=True, exist_ok=True)

# In-memory session store: session_id → vector store
_SESSIONS: Dict[str, ResumeVectorStore] = {}

# ── App setup ─────────────────────────────────────────────────────────

app = FastAPI(title="JobPilot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tracker_router)
app.include_router(settings_router)
app.include_router(auth_router)
app.include_router(admin_router)


@app.on_event("startup")
def startup():
    # Init application tracker DB
    init_db()
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()

    # Init user DB and seed default accounts
    from services.user_service import init_user_db, seed_default_users, SessionLocal as UserSession
    init_user_db()
    user_db = UserSession()
    try:
        seed_default_users(user_db)
    finally:
        user_db.close()


# ── Logging helper ────────────────────────────────────────────────────

def log_llm(event: str, data: dict) -> None:
    record = {"ts": datetime.utcnow().isoformat(), "event": event, **data}
    with open(LOG_FILE, "a") as f:
        f.write(json.dumps(record) + "\n")


# ── Request / Response schemas ────────────────────────────────────────

class ScrapeRequest(BaseModel):
    url: str


class GenerateRequest(BaseModel):
    session_id: str
    job_url: str


# ── Endpoints ─────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/api/upload-resume")
async def upload_resume(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    pdf_bytes = await file.read()
    if len(pdf_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 10 MB limit.")

    # Parse
    try:
        chunks = parse_resume_bytes(pdf_bytes)
        pages  = count_pages(pdf_bytes)
    except ResumeParserError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured.")

    # Embed
    vs = ResumeVectorStore(api_key)
    vs.build(chunks)

    session_id = str(uuid.uuid4())
    _SESSIONS[session_id] = vs

    log_llm("upload_resume", {"session_id": session_id, "chunks": len(chunks), "pages": pages})
    return {"session_id": session_id, "pages": pages, "chunks": len(chunks)}


@app.post("/api/scrape")
async def scrape(request: ScrapeRequest):
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured.")
    try:
        job_data = await scrape_job(request.url, api_key)
    except RuntimeError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    log_llm("scrape_job", {"url": request.url, "title": job_data.get("title")})
    return job_data


@app.post("/api/generate")
async def generate(request: GenerateRequest):
    vs = _SESSIONS.get(request.session_id)
    if not vs:
        raise HTTPException(status_code=404, detail="Session not found. Please re-upload your resume.")
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured.")

    # Re-scrape job for fresh data
    try:
        job_data = await scrape_job(request.job_url, api_key)
    except RuntimeError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # Run tailoring agent
    agent = TailoringAgent(api_key, vs)
    result = await agent.run(job_data)
    log_llm("generate", {
        "session_id": request.session_id,
        "match_score": result.get("match_score"),
        "matched": len(result.get("matched_skills", [])),
    })

    # Generate PDFs
    bullets      = result.get("tailored_bullets", [])
    cover_letter = result.get("cover_letter", "")
    matched      = result.get("matched_skills", [])

    resume_pdf_bytes = generate_resume_pdf(
        name="Candidate",
        email="candidate@email.com",
        job_title=job_data.get("title", ""),
        company=job_data.get("company", ""),
        bullets=bullets,
        skills=matched or job_data.get("required_skills", [])[:8],
    )
    cl_pdf_bytes = generate_cover_letter_pdf(
        name="Candidate",
        email="candidate@email.com",
        job_title=job_data.get("title", ""),
        company=job_data.get("company", ""),
        cover_letter_text=cover_letter,
    )

    # Save PDFs
    uid = str(uuid.uuid4())[:8]
    resume_path = GENERATED_DIR / f"resume_{uid}.pdf"
    cl_path     = GENERATED_DIR / f"cover_{uid}.pdf"
    resume_path.write_bytes(resume_pdf_bytes)
    cl_path.write_bytes(cl_pdf_bytes)

    # Track
    db = SessionLocal()
    try:
        app_record = create_application(
            db,
            job_title=job_data.get("title", "Unknown Role"),
            company=job_data.get("company", "Unknown Company"),
            url=request.job_url,
            match_score=result.get("match_score", 0),
            status=ApplicationStatus.Applied,
            resume_path=str(resume_path),
            cover_letter_path=str(cl_path),
        )
        app_id = app_record.id
    finally:
        db.close()

    return {
        "resume_url":       f"/api/download/{resume_path.name}",
        "cover_letter_url": f"/api/download/{cl_path.name}",
        "match_score":      result.get("match_score", 0),
        "matched_skills":   result.get("matched_skills", []),
        "missing_skills":   result.get("missing_skills", []),
        "application_id":   app_id,
    }


@app.get("/api/download/{file_id}")
def download_file(file_id: str):
    # Security: only allow alphanumeric + underscore + dot
    import re
    if not re.match(r'^[\w.\-]+$', file_id):
        raise HTTPException(status_code=400, detail="Invalid file ID.")
    path = GENERATED_DIR / file_id
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path, media_type="application/pdf", filename=file_id)
