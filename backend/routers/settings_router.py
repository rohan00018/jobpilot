"""Settings router — read and write backend configuration."""
from __future__ import annotations

import os
import re
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api/settings", tags=["settings"])

ENV_FILE = Path(__file__).parent.parent / ".env"


def _read_env() -> dict:
    values: dict = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, _, v = line.partition("=")
                values[k.strip()] = v.strip()
    return values


def _write_env(data: dict) -> None:
    lines = []
    for k, v in data.items():
        lines.append(f"{k}={v}")
        os.environ[k] = str(v)
    ENV_FILE.write_text("\n".join(lines) + "\n")


class SettingsModel(BaseModel):
    openai_api_key: str = ""
    candidate_name: str = ""
    candidate_email: str = ""
    default_status: str = "Applied"


class SettingsSaveResponse(BaseModel):
    ok: bool
    message: str


@router.get("", response_model=SettingsModel)
def get_settings():
    env = _read_env()
    return SettingsModel(
        openai_api_key="***" if env.get("OPENAI_API_KEY") else "",  # mask key
        candidate_name=env.get("CANDIDATE_NAME", ""),
        candidate_email=env.get("CANDIDATE_EMAIL", ""),
        default_status=env.get("DEFAULT_STATUS", "Applied"),
    )


@router.post("", response_model=SettingsSaveResponse)
def save_settings(body: SettingsModel):
    env = _read_env()
    # Only update API key if a new one was provided (not the masked value)
    if body.openai_api_key and body.openai_api_key != "***":
        env["OPENAI_API_KEY"] = body.openai_api_key
    env["CANDIDATE_NAME"] = body.candidate_name
    env["CANDIDATE_EMAIL"] = body.candidate_email
    env["DEFAULT_STATUS"] = body.default_status
    _write_env(env)
    return SettingsSaveResponse(ok=True, message="Settings saved successfully.")
