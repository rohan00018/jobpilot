"""Job scraper using Playwright (async) + GPT-4o-mini for structured extraction.

Returns: { title, company, required_skills, preferred_skills,
           responsibilities, qualifications }
"""
from __future__ import annotations

import json
import re
from typing import Any, Dict, Optional

import httpx
from bs4 import BeautifulSoup
from openai import AsyncOpenAI


SYSTEM_PROMPT = """You are a job-posting parser. Given raw HTML or text from a job posting,
extract the following fields as JSON (no markdown fences):
{
  "title": "...",
  "company": "...",
  "required_skills": ["..."],
  "preferred_skills": ["..."],
  "responsibilities": ["..."],
  "qualifications": ["..."]
}
Return ONLY the JSON object. If a field has no data, use an empty list or empty string."""


async def _fetch_with_playwright(url: str) -> str:
    """Fetch JS-rendered HTML using Playwright async."""
    try:
        from playwright.async_api import async_playwright
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            await page.goto(url, wait_until="networkidle", timeout=30_000)
            content = await page.content()
            await browser.close()
            return content
    except Exception as exc:
        raise RuntimeError(f"Playwright fetch failed: {exc}") from exc


def _fetch_with_httpx(url: str) -> str:
    """Fallback static fetch using httpx + BeautifulSoup."""
    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0 Safari/537.36"
            )
        }
        resp = httpx.get(url, headers=headers, follow_redirects=True, timeout=20)
        resp.raise_for_status()
        return resp.text
    except Exception as exc:
        raise RuntimeError(f"HTTP fallback failed: {exc}") from exc


def _extract_text(html: str) -> str:
    """Strip HTML to plain text for GPT context."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    # Collapse whitespace
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return "\n".join(lines)[:12_000]  # cap at ~12k chars


async def _gpt_extract(text: str, client: AsyncOpenAI) -> Dict[str, Any]:
    """Send cleaned text to GPT-4o-mini for structured extraction."""
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Job posting text:\n\n{text}"},
        ],
        temperature=0,
        max_tokens=1000,
    )
    raw = response.choices[0].message.content or "{}"
    # Strip possible markdown fences
    raw = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    raw = re.sub(r"\s*```$", "", raw.strip())
    return json.loads(raw)


async def scrape_job(url: str, openai_api_key: str) -> Dict[str, Any]:
    """
    Main entry: scrape job posting and extract structured data.
    Tries Playwright first, falls back to httpx on failure. Retries 3×.
    """
    client = AsyncOpenAI(api_key=openai_api_key)

    last_error: Optional[Exception] = None
    for attempt in range(3):
        try:
            # Try Playwright first
            try:
                html = await _fetch_with_playwright(url)
            except Exception:
                html = _fetch_with_httpx(url)

            if "captcha" in html.lower() or "cf-challenge" in html.lower():
                raise RuntimeError("CAPTCHA detected — cannot scrape this page automatically.")

            text = _extract_text(html)
            data = await _gpt_extract(text, client)
            return data
        except Exception as exc:
            last_error = exc
            if attempt < 2:
                import asyncio
                await asyncio.sleep(1.5 * (attempt + 1))

    raise RuntimeError(f"Failed to scrape job after 3 attempts: {last_error}")
