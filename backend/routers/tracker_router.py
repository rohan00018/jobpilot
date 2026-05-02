"""FastAPI router for application tracking CRUD."""
from __future__ import annotations

from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from services.tracker import (
    ApplicationStatus, get_db,
    get_applications, get_application,
    update_application_status, delete_application,
)

router = APIRouter(prefix="/api/applications", tags=["applications"])


# ── Pydantic schemas ──────────────────────────────────────────────────

class ApplicationOut(BaseModel):
    id: int
    job_title: str
    company: str
    url: str
    match_score: int
    status: str
    date_applied: datetime
    resume_path: Optional[str]
    cover_letter_path: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True


class StatusUpdate(BaseModel):
    status: ApplicationStatus


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("", response_model=List[ApplicationOut])
def list_applications(db: Session = Depends(get_db)):
    return get_applications(db)


@router.get("/{app_id}", response_model=ApplicationOut)
def get_single_application(app_id: int, db: Session = Depends(get_db)):
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.patch("/{app_id}", response_model=ApplicationOut)
def patch_status(app_id: int, body: StatusUpdate, db: Session = Depends(get_db)):
    app = update_application_status(db, app_id, body.status)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.delete("/{app_id}")
def remove_application(app_id: int, db: Session = Depends(get_db)):
    deleted = delete_application(db, app_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Application not found")
    return {"ok": True}
