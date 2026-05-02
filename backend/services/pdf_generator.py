"""PDF generator using ReportLab for resume and cover letter."""
from __future__ import annotations

import io
from typing import Dict, Any, List

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable, ListFlowable, ListItem
)
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER


def _base_doc(buffer: io.BytesIO) -> SimpleDocTemplate:
    return SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=inch,
        leftMargin=inch,
        topMargin=inch,
        bottomMargin=inch,
    )


def generate_resume_pdf(
    name: str,
    email: str,
    job_title: str,
    company: str,
    bullets: List[str],
    skills: List[str],
) -> bytes:
    """Generate a tailored resume PDF and return bytes."""
    buffer = io.BytesIO()
    doc = _base_doc(buffer)
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "ResumeTitle",
        fontSize=18,
        fontName="Helvetica-Bold",
        spaceAfter=4,
        alignment=TA_CENTER,
    )
    sub_style = ParagraphStyle(
        "ResumeSub",
        fontSize=10,
        fontName="Helvetica",
        textColor=colors.HexColor("#6B7280"),
        spaceAfter=12,
        alignment=TA_CENTER,
    )
    section_style = ParagraphStyle(
        "Section",
        fontSize=11,
        fontName="Helvetica-Bold",
        spaceBefore=14,
        spaceAfter=4,
        textColor=colors.HexColor("#111827"),
    )
    body_style = ParagraphStyle(
        "Body",
        fontSize=10,
        fontName="Helvetica",
        leading=15,
        textColor=colors.HexColor("#374151"),
    )

    story = [
        Paragraph(name, title_style),
        Paragraph(email, sub_style),
        HRFlowable(width="100%", thickness=1, color=colors.HexColor("#E5E7EB")),
        Spacer(1, 0.15 * inch),
        Paragraph(f"APPLICATION FOR: {job_title.upper()} @ {company.upper()}", section_style),
        HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")),
        Spacer(1, 0.1 * inch),
        Paragraph("EXPERIENCE HIGHLIGHTS", section_style),
        HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")),
        Spacer(1, 0.05 * inch),
    ]

    # Bullet points
    bullet_items = [ListItem(Paragraph(b, body_style), bulletColor=colors.HexColor("#2563EB")) for b in bullets]
    story.append(ListFlowable(bullet_items, bulletType="bullet", leftIndent=10))
    story.append(Spacer(1, 0.15 * inch))

    # Skills
    story.append(Paragraph("RELEVANT SKILLS", section_style))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")))
    story.append(Spacer(1, 0.05 * inch))
    story.append(Paragraph(" • ".join(skills), body_style))

    doc.build(story)
    return buffer.getvalue()


def generate_cover_letter_pdf(
    name: str,
    email: str,
    job_title: str,
    company: str,
    cover_letter_text: str,
) -> bytes:
    """Generate a cover letter PDF and return bytes."""
    buffer = io.BytesIO()
    doc = _base_doc(buffer)
    styles = getSampleStyleSheet()

    header_style = ParagraphStyle(
        "Header",
        fontSize=12,
        fontName="Helvetica-Bold",
        spaceAfter=4,
        textColor=colors.HexColor("#111827"),
    )
    sub_style = ParagraphStyle(
        "Sub",
        fontSize=10,
        fontName="Helvetica",
        spaceAfter=20,
        textColor=colors.HexColor("#6B7280"),
    )
    body_style = ParagraphStyle(
        "Body",
        fontSize=10,
        fontName="Helvetica",
        leading=16,
        spaceAfter=12,
        textColor=colors.HexColor("#374151"),
    )

    story = [
        Paragraph(name, header_style),
        Paragraph(email, sub_style),
        HRFlowable(width="100%", thickness=1, color=colors.HexColor("#E5E7EB")),
        Spacer(1, 0.2 * inch),
    ]

    for para in cover_letter_text.split("\n\n"):
        para = para.strip()
        if para:
            story.append(Paragraph(para.replace("\n", " "), body_style))

    doc.build(story)
    return buffer.getvalue()
