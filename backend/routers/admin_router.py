"""Admin router — user management and system stats (requires admin role)."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from auth import require_admin
from services.user_service import (
    SessionLocal, get_all_users, get_user_by_id,
    update_user, delete_user, UserRole,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── Schemas ───────────────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime]


class UpdateUserBody(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None


class StatsOut(BaseModel):
    total_users: int
    active_users: int
    admin_users: int
    total_applications: int
    has_openai_key: bool
    faiss_index_exists: bool
    db_size_kb: float


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/stats", response_model=StatsOut)
def get_stats(
    _: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    import os
    from pathlib import Path
    from services.tracker import SessionLocal as AppSessionLocal, Application

    users = get_all_users(db)

    # Application count from application DB
    app_db = AppSessionLocal()
    try:
        total_apps = app_db.query(Application).count()
    finally:
        app_db.close()

    data_dir = Path(__file__).parent.parent / "data"
    faiss_exists = (data_dir / "faiss_index").exists()
    db_size = 0.0
    users_db_path = data_dir / "users.db"
    if users_db_path.exists():
        db_size = round(users_db_path.stat().st_size / 1024, 1)

    return StatsOut(
        total_users=len(users),
        active_users=sum(1 for u in users if u.is_active),
        admin_users=sum(1 for u in users if u.role == UserRole.admin),
        total_applications=total_apps,
        has_openai_key=bool(os.getenv("OPENAI_API_KEY")),
        faiss_index_exists=faiss_exists,
        db_size_kb=db_size,
    )


@router.get("/users", response_model=List[UserOut])
def list_users(
    _: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return [
        UserOut(
            id=u.id,
            username=u.username,
            email=u.email,
            role=u.role.value,
            is_active=u.is_active,
            created_at=u.created_at,
            last_login=u.last_login,
        )
        for u in get_all_users(db)
    ]


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user_endpoint(
    user_id: int,
    body: UpdateUserBody,
    payload: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    # Prevent admin from demoting themselves
    if str(user_id) == payload.get("sub") and body.role and body.role != "admin":
        raise HTTPException(status_code=400, detail="Cannot change your own role.")

    updates = {}
    if body.role is not None:
        try:
            updates["role"] = UserRole(body.role)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid role: {body.role}")
    if body.is_active is not None:
        updates["is_active"] = body.is_active

    user = update_user(db, user_id, **updates)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role.value,
        is_active=user.is_active,
        created_at=user.created_at,
        last_login=user.last_login,
    )


@router.delete("/users/{user_id}")
def delete_user_endpoint(
    user_id: int,
    payload: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if str(user_id) == payload.get("sub"):
        raise HTTPException(status_code=400, detail="Cannot delete your own account.")
    if not delete_user(db, user_id):
        raise HTTPException(status_code=404, detail="User not found.")
    return {"ok": True, "message": "User deleted."}
