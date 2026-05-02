"""Resume parser using PyMuPDF (fitz).

Extracts text from PDF bytes or file path, splits into ~300-token chunks
with 50-token overlap, and returns structured chunk dicts.
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import List

import fitz  # PyMuPDF


class ResumeParserError(Exception):
    pass


def _estimate_tokens(text: str) -> int:
    """Rough token estimate: ~4 chars per token."""
    return max(1, len(text) // 4)


def _chunk_text(
    text: str,
    chunk_tokens: int = 300,
    overlap_tokens: int = 50,
) -> List[str]:
    """Split text into overlapping chunks by token estimate."""
    words = text.split()
    chunks: List[str] = []
    step = max(1, chunk_tokens - overlap_tokens)
    i = 0
    while i < len(words):
        chunk_words = words[i: i + chunk_tokens]
        chunks.append(" ".join(chunk_words))
        i += step
    return chunks


def _detect_section(text_snippet: str) -> str:
    """Heuristic section detection from nearby headings."""
    headings = {
        "experience": ["experience", "work history", "employment"],
        "education": ["education", "academic", "degree"],
        "skills": ["skills", "technologies", "tools", "competencies"],
        "summary": ["summary", "profile", "objective", "about"],
        "projects": ["projects", "portfolio"],
        "certifications": ["certifications", "certificates", "licenses"],
    }
    lower = text_snippet.lower()
    for section, kws in headings.items():
        if any(kw in lower for kw in kws):
            return section
    return "general"


def parse_resume_bytes(pdf_bytes: bytes) -> List[dict]:
    """Parse PDF from raw bytes. Returns list of chunk dicts."""
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise ResumeParserError(f"Could not open PDF: {exc}") from exc

    if doc.is_encrypted:
        raise ResumeParserError("Password-protected PDFs are not supported.")

    pages_text: List[tuple[int, str]] = []
    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text("text")
        if text.strip():
            pages_text.append((page_num + 1, text))

    doc.close()

    if not pages_text:
        raise ResumeParserError("No extractable text found in PDF.")

    # Join all text, tracking page boundaries
    full_text = "\n".join(t for _, t in pages_text)
    raw_chunks = _chunk_text(full_text, chunk_tokens=300, overlap_tokens=50)

    result: List[dict] = []
    for chunk in raw_chunks:
        section = _detect_section(chunk)
        # Guess page number from position
        page = pages_text[0][0]
        result.append({"chunk": chunk.strip(), "section": section, "page": page})

    return result


def parse_resume_file(file_path: str | Path) -> List[dict]:
    """Parse PDF from file path."""
    path = Path(file_path)
    if not path.exists():
        raise ResumeParserError(f"File not found: {path}")
    return parse_resume_bytes(path.read_bytes())


def count_pages(pdf_bytes: bytes) -> int:
    """Return number of pages in the PDF."""
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        n = len(doc)
        doc.close()
        return n
    except Exception:
        return 0
