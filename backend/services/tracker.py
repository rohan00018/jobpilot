"""SQLAlchemy tracker service — Applications database + CRUD + seeding."""
from __future__ import annotations

import enum
import os
from datetime import date, datetime
from pathlib import Path
from typing import List, Optional

from sqlalchemy import (
    Column, DateTime, Enum, Float, Integer, String, Text, create_engine, func
)
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DB_URL = os.getenv("DATABASE_URL", "sqlite:///./data/applications.db")

# Ensure data directory exists
Path("data").mkdir(exist_ok=True)

engine = create_engine(DB_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class ApplicationStatus(str, enum.Enum):
    Applied   = "Applied"
    Pending   = "Pending"
    Interview = "Interview"
    Rejected  = "Rejected"
    Offer     = "Offer"


class Application(Base):
    __tablename__ = "applications"

    id                 = Column(Integer, primary_key=True, index=True)
    job_title          = Column(String(200), nullable=False)
    company            = Column(String(200), nullable=False)
    url                = Column(Text, nullable=False, default="")
    match_score        = Column(Integer, default=0)
    status             = Column(Enum(ApplicationStatus), default=ApplicationStatus.Applied)
    date_applied       = Column(DateTime, default=datetime.utcnow)
    resume_path        = Column(String(500), nullable=True)
    cover_letter_path  = Column(String(500), nullable=True)
    notes              = Column(Text, nullable=True)


# ── DB init ───────────────────────────────────────────────────────────

def init_db() -> None:
    Base.metadata.create_all(bind=engine)


# ── CRUD ──────────────────────────────────────────────────────────────

def create_application(
    db: Session,
    job_title: str,
    company: str,
    url: str,
    match_score: int,
    status: ApplicationStatus = ApplicationStatus.Applied,
    resume_path: Optional[str] = None,
    cover_letter_path: Optional[str] = None,
    notes: Optional[str] = None,
) -> Application:
    app = Application(
        job_title=job_title,
        company=company,
        url=url,
        match_score=match_score,
        status=status,
        date_applied=datetime.utcnow(),
        resume_path=resume_path,
        cover_letter_path=cover_letter_path,
        notes=notes,
    )
    db.add(app)
    db.commit()
    db.refresh(app)
    return app


def get_applications(db: Session) -> List[Application]:
    return db.query(Application).order_by(Application.date_applied.desc()).all()


def get_application(db: Session, app_id: int) -> Optional[Application]:
    return db.query(Application).filter(Application.id == app_id).first()


def update_application_status(
    db: Session, app_id: int, status: ApplicationStatus
) -> Optional[Application]:
    app = get_application(db, app_id)
    if app:
        app.status = status
        db.commit()
        db.refresh(app)
    return app


def delete_application(db: Session, app_id: int) -> bool:
    app = get_application(db, app_id)
    if app:
        db.delete(app)
        db.commit()
        return True
    return False


# ── Seed data ─────────────────────────────────────────────────────────

DEMO_APPS = [
    dict(job_title="Senior Software Engineer",   company="Stripe",    url="https://stripe.com/jobs",        match_score=91, status=ApplicationStatus.Interview),
    dict(job_title="ML Research Engineer",       company="Anthropic", url="https://anthropic.com/careers",  match_score=78, status=ApplicationStatus.Applied),
    dict(job_title="Backend Engineer, Platform", company="Figma",     url="https://figma.com/jobs",         match_score=84, status=ApplicationStatus.Offer),
    dict(job_title="Data Engineer",              company="Databricks",url="https://databricks.com/careers", match_score=62, status=ApplicationStatus.Rejected),
    dict(job_title="Software Engineer II",       company="Linear",    url="https://linear.app/careers",     match_score=55, status=ApplicationStatus.Pending),
]


def seed_demo_data(db: Session) -> None:
    """Seed 5 demo applications if the table is empty."""
    if db.query(Application).count() > 0:
        return
    import random
    from datetime import timedelta
    base_date = datetime.utcnow()
    for i, entry in enumerate(DEMO_APPS):
        app = Application(
            **entry,
            date_applied=base_date - timedelta(days=i * 3 + random.randint(0, 2)),
        )
        db.add(app)
    db.commit()


# ── Dependency ────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
