#!/usr/bin/env python3
"""
ClaudioTutoring — permanent Formulario PDF template (Code Interpreter).

Visual identity (do not reinvent):
- Brand green #087F5B / deep #065F46 / soft #E7F6F0
- A4 portrait, compact 2-column cheat sheet
- Max 2 pages, no cover page
- Formula boxes with short titles
- Definition (blue) / note (amber) boxes when useful
- Constants table near the end if needed

The model should COPY this file, fill CONTENT, keep styling.
Prefer 1 page; never exceed 2 pages.

Libraries typically available: reportlab, matplotlib, numpy, pillow.
Do NOT assume a full LaTeX TeX Live install. Use ReportLab Paragraphs
with Unicode math symbols (∇, ∂, ∫, ∑, π, ε, …) and carefully formatted text.
"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
    NextPageTemplate,
    PageTemplate,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# --- Brand palette (permanent) ---
GREEN = colors.HexColor("#087F5B")
GREEN_DEEP = colors.HexColor("#065F46")
GREEN_SOFT = colors.HexColor("#E7F6F0")
INK = colors.HexColor("#101F19")
MUTED = colors.HexColor("#4A675C")
LINE = colors.HexColor("#C9DDD4")
FORMULA_BG = colors.HexColor("#F3FAF7")
DEF_BG = colors.HexColor("#E8F2FC")
DEF_BORDER = colors.HexColor("#B7CFE8")
NOTE_BG = colors.HexColor("#FFF6E4")
NOTE_BORDER = colors.HexColor("#E8D3A2")
GOLD = colors.HexColor("#A8843A")


def build_styles():
    base = getSampleStyleSheet()
    styles = {
        "brand": ParagraphStyle(
            "brand",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=7,
            textColor=GREEN,
            letterSpacing=1.2,
            spaceAfter=1,
        ),
        "title": ParagraphStyle(
            "title",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=13,
            textColor=INK,
            leading=15,
            spaceAfter=1,
        ),
        "subtitle": ParagraphStyle(
            "subtitle",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            textColor=MUTED,
            spaceAfter=4,
        ),
        "section": ParagraphStyle(
            "section",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            textColor=GREEN_DEEP,
            spaceBefore=4,
            spaceAfter=3,
            leftIndent=2,
        ),
        "ftitle": ParagraphStyle(
            "ftitle",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=7,
            textColor=GREEN_DEEP,
            spaceAfter=1,
        ),
        "formula": ParagraphStyle(
            "formula",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            textColor=INK,
            alignment=TA_CENTER,
            leading=11,
        ),
        "cond": ParagraphStyle(
            "cond",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=6.5,
            textColor=MUTED,
            spaceBefore=1,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            textColor=INK,
            leading=9.5,
        ),
        "label": ParagraphStyle(
            "label",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=6.5,
            textColor=colors.HexColor("#1A4F7A"),
        ),
        "footer": ParagraphStyle(
            "footer",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=6.5,
            textColor=MUTED,
        ),
    }
    return styles


def formula_box(styles, title: str, math_html: str, condition: str | None = None):
    """Compact green formula card."""
    rows = [[Paragraph(title, styles["ftitle"])], [Paragraph(math_html, styles["formula"])]]
    if condition:
        rows.append([Paragraph(condition, styles["cond"])])
    t = Table(rows, colWidths=[88 * mm])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), FORMULA_BG),
                ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#CFE8DC")),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("LINEBEFORE", (0, 0), (0, -1), 2.2, GREEN),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 2 * mm)])


def def_box(styles, title: str, body_html: str):
    label = Paragraph(f"DEFINIZIONE · {title}", styles["label"])
    body = Paragraph(body_html, styles["body"])
    t = Table([[label], [body]], colWidths=[88 * mm])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), DEF_BG),
                ("BOX", (0, 0), (-1, -1), 0.6, DEF_BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 2 * mm)])


def note_box(styles, body_html: str):
    label = Paragraph("NOTA", ParagraphStyle("nl", parent=styles["label"], textColor=colors.HexColor("#8A5A10")))
    body = Paragraph(body_html, styles["body"])
    t = Table([[label], [body]], colWidths=[88 * mm])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NOTE_BG),
                ("BOX", (0, 0), (-1, -1), 0.6, NOTE_BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 2 * mm)])


def header_block(styles, title: str, subtitle: str):
    return [
        Paragraph("CLAUDIOTUTORING · FORMULARIO", styles["brand"]),
        Paragraph(title, styles["title"]),
        Paragraph(subtitle, styles["subtitle"]),
    ]


def add_page_number(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(GREEN)
    canvas.setLineWidth(1)
    canvas.line(12 * mm, 10 * mm, A4[0] - 12 * mm, 10 * mm)
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(MUTED)
    canvas.drawString(12 * mm, 6 * mm, "claudiotutoring.com")
    canvas.drawRightString(A4[0] - 12 * mm, 6 * mm, f"{doc.page}")
    canvas.restoreState()


def build_example_pdf(output_path: str = "/mnt/data/formulario_claudiotutoring.pdf") -> str:
    """
    Minimal example showing the permanent layout.
    Replace CONTENT with extracted formulas from the student material.
    """
    styles = build_styles()
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=10 * mm,
        bottomMargin=14 * mm,
    )

    story = []
    story.extend(
        header_block(
            styles,
            "Esempio — Formulario compatto",
            "ClaudioTutoring · Equilibrato · Max 2 pag. A4",
        )
    )
    story.append(Paragraph("1. Sezione esempio", styles["section"]))
    story.append(
        formula_box(
            styles,
            "Identità di Eulero",
            "e<sup>iπ</sup> + 1 = 0",
            "forma esponenziale complessa",
        )
    )
    story.append(
        def_box(
            styles,
            "Serie di Fourier",
            "Sviluppo di una funzione periodica in polinomio trigonometrico infinito.",
        )
    )
    story.append(note_box(styles, "Usa entrambe le colonne; niente copertina; max 2 pagine."))

    # Two-column-ish denser packing: use a 2-col table of KeepTogether blocks in real runs.
    # For production output the model should pack left/right columns explicitly with a Table([[left],[right]])
    # or Frame-based BaseDocTemplate. Keep total pages ≤ 2.

    doc.build(story, onFirstPage=add_page_number, onLaterPages=add_page_number)

    # Validate page count with pypdf / PyPDF2 if available
    try:
        from pypdf import PdfReader  # type: ignore

        n = len(PdfReader(output_path).pages)
        if n < 1 or n > 2:
            raise RuntimeError(f"Page count must be 1–2, got {n}")
    except ImportError:
        pass

    return output_path


if __name__ == "__main__":
    path = build_example_pdf()
    print("Wrote", path)
