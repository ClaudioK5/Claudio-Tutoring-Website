#!/usr/bin/env python3
"""
ClaudioTutoring — Golden Template Eserciziario AI (Code Interpreter).

MUST match style-mock.pdf academic sheet format:
- Dense numbered traces WITH full mathematical statements (never empty prompts)
- PARTE I — Tracce / Esercizi then PARTE II — Soluzioni
- Optional Livello 1/2/3 section headers for progressive difficulty
- Branded header + footer + page numbers

Visual identity (print-friendly):
- White page background, graphite text (#15171C)
- Amber accents (#D97706 / #F59E0B / #FCD34D)
- Soft cream surfaces (#FFFBEB)
- A4 portrait

Libraries: reportlab, matplotlib, numpy, pillow.
Do NOT assume full TeX Live. Prefer matplotlib mathtext for formulas.
No hard page limit — length follows exercise count + solutions.
"""

from __future__ import annotations

import re
from io import BytesIO
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Flowable,
    Image,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# --- Amber & Graphite (print) ---
AMBER = colors.HexColor("#D97706")
AMBER_ACCENT = colors.HexColor("#F59E0B")
AMBER_SOFT = colors.HexColor("#FFFBEB")
AMBER_LINE = colors.HexColor("#FCD34D")
GRAPHITE = colors.HexColor("#15171C")
MUTED = colors.HexColor("#4B5563")
RULE = colors.HexColor("#E5E7EB")
WHITE = colors.white


def build_styles():
    base = getSampleStyleSheet()
    return {
        "brand": ParagraphStyle(
            "brand",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            textColor=AMBER,
            letterSpacing=1.1,
            spaceAfter=2,
        ),
        "title": ParagraphStyle(
            "title",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=16,
            textColor=GRAPHITE,
            leading=19,
            spaceAfter=2,
        ),
        "subtitle": ParagraphStyle(
            "subtitle",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            textColor=MUTED,
            spaceAfter=8,
        ),
        "part": ParagraphStyle(
            "part",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=12,
            textColor=AMBER,
            spaceBefore=6,
            spaceAfter=8,
        ),
        "section": ParagraphStyle(
            "section",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            textColor=GRAPHITE,
            spaceBefore=8,
            spaceAfter=5,
        ),
        "ex_title": ParagraphStyle(
            "ex_title",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=GRAPHITE,
            spaceAfter=3,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            textColor=GRAPHITE,
            leading=12,
            alignment=TA_JUSTIFY,
        ),
        "sol_label": ParagraphStyle(
            "sol_label",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            textColor=AMBER,
            spaceBefore=2,
            spaceAfter=3,
        ),
        "footer": ParagraphStyle(
            "footer",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7,
            textColor=MUTED,
        ),
        "math_fallback": ParagraphStyle(
            "math_fallback",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            textColor=GRAPHITE,
            alignment=TA_CENTER,
            leading=12,
        ),
    }


def to_mathtext(expr: str) -> str:
    s = (expr or "").strip()
    if not s:
        return ""
    s = re.sub(r"^\$\$([\s\S]*)\$\$$", r"\1", s.strip())
    s = re.sub(r"^\$([\s\S]*)\$$", r"\1", s.strip())
    repl = {
        "∇": r"\nabla ",
        "∂": r"\partial ",
        "∫": r"\int ",
        "∑": r"\sum ",
        "√": r"\sqrt",
        "∞": r"\infty ",
        "π": r"\pi ",
        "θ": r"\theta ",
        "ε": r"\varepsilon ",
        "μ": r"\mu ",
        "·": r"\cdot ",
        "×": r"\times ",
        "≤": r"\leq ",
        "≥": r"\geq ",
        "≠": r"\neq ",
        "±": r"\pm ",
        "²": r"^2",
        "³": r"^3",
        "₀": r"_0",
        "₁": r"_1",
        "₂": r"_2",
    }
    for k, v in sorted(repl.items(), key=lambda kv: -len(kv[0])):
        s = s.replace(k, v)
    if r"\frac" not in s and "/" in s:
        s = re.sub(
            r"\(([^()]{1,48})\)\s*/\s*\(([^()]{1,48})\)",
            r"\\frac{\1}{\2}",
            s,
        )
    for a, b in {
        r"\displaystyle": "",
        r"\limits": "",
        r"\left": "",
        r"\right": "",
    }.items():
        s = s.replace(a, b)
    return re.sub(r"[ \t]+", " ", s).strip()


def render_math(expr: str, fontsize: float = 11, dpi: int = 180) -> Flowable:
    raw = (expr or "").strip()
    mt = to_mathtext(raw)
    if not mt:
        return Spacer(1, 1)
    display = mt if mt.startswith("$") else f"${mt}$"
    try:
        fig = plt.figure(dpi=dpi)
        fig.patch.set_alpha(0.0)
        ax = fig.add_axes([0, 0, 1, 1])
        ax.set_axis_off()
        ax.text(
            0.5,
            0.5,
            display,
            fontsize=fontsize,
            color="#15171C",
            ha="center",
            va="center",
            transform=ax.transAxes,
        )
        buf = BytesIO()
        fig.savefig(
            buf,
            format="png",
            dpi=dpi,
            transparent=True,
            bbox_inches="tight",
            pad_inches=0.04,
        )
        plt.close(fig)
        buf.seek(0)
        from PIL import Image as PILImage

        im = PILImage.open(buf)
        pw, ph = im.size
        max_w = float(160 * mm)
        scale = min(1.0, max_w / float(pw)) if pw else 1.0
        draw_w, draw_h = pw * scale, ph * scale
        max_h = float(22 * mm)
        if draw_h > max_h:
            s2 = max_h / draw_h
            draw_w *= s2
            draw_h *= s2
        out = BytesIO()
        im.save(out, format="PNG")
        out.seek(0)
        img = Image(out, width=draw_w, height=draw_h)
        img.hAlign = "CENTER"
        return img
    except Exception:
        try:
            plt.close("all")
        except Exception:
            pass
        safe = raw.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        return Paragraph(safe, build_styles()["math_fallback"])


def exercise_block(styles, number: int, statement_html: str, math_exprs=None):
    rows = [[Paragraph(f"Esercizio {number}", styles["ex_title"])]]
    rows.append([Paragraph(statement_html, styles["body"])])
    for expr in math_exprs or []:
        rows.append([render_math(expr)])
    t = Table(rows, colWidths=[180 * mm])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), AMBER_SOFT),
                ("BOX", (0, 0), (-1, -1), 0.7, AMBER_LINE),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEBEFORE", (0, 0), (0, -1), 2.5, AMBER),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 3.5 * mm)])


def solution_block(styles, number: int, body_html: str, math_exprs=None):
    parts = [
        Paragraph(f"Soluzione {number}", styles["sol_label"]),
        Paragraph(body_html, styles["body"]),
    ]
    for expr in math_exprs or []:
        parts.append(render_math(expr, fontsize=10))
    return KeepTogether(parts + [Spacer(1, 4 * mm)])


def header_block(styles, title: str, subtitle: str):
    return [
        Paragraph("CLAUDIOTUTORING · ESERCIZIARIO", styles["brand"]),
        Paragraph(title, styles["title"]),
        Paragraph(subtitle, styles["subtitle"]),
    ]


def add_page_decor(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(AMBER)
    canvas.setLineWidth(1.2)
    canvas.line(14 * mm, A4[1] - 12 * mm, A4[0] - 14 * mm, A4[1] - 12 * mm)
    canvas.setStrokeColor(RULE)
    canvas.setLineWidth(0.6)
    canvas.line(14 * mm, 12 * mm, A4[0] - 14 * mm, 12 * mm)
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(14 * mm, 7 * mm, "claudiotutoring.com · Dispensa didattica")
    canvas.drawRightString(A4[0] - 14 * mm, 7 * mm, f"Pagina {doc.page}")
    canvas.restoreState()


def build_example_pdf(output_path: str = "/mnt/data/eserciziario_claudiotutoring.pdf") -> str:
    styles = build_styles()
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=18 * mm,
        bottomMargin=16 * mm,
    )
    story = []
    story.extend(
        header_block(
            styles,
            "Esempio — Eserciziario personalizzato",
            "Analisi Matematica 2 · Livello esame · Soluzioni dettagliate",
        )
    )
    story.append(Paragraph("PARTE I — Tracce degli Esercizi", styles["part"]))
    story.append(Paragraph("Livello 1 — Esempio con formula completa", styles["section"]))
    story.append(
        exercise_block(
            styles,
            1,
            "Classificare i punti stazionari di <i>f</i>. Indicare minimo, massimo o sella.",
            [r"f(x,y)=(x-2)^2+2(y+1)^2"],
        )
    )
    story.append(PageBreak())
    story.append(Paragraph("PARTE II — Soluzioni", styles["part"]))
    story.append(
        solution_block(
            styles,
            1,
            "Il gradiente si annulla in (2,-1). L'Hessiana è definita positiva: minimo stretto.",
            [r"H=\mathrm{diag}(2,4)"],
        )
    )
    doc.build(story, onFirstPage=add_page_decor, onLaterPages=add_page_decor)
    return output_path


if __name__ == "__main__":
    print("Wrote", build_example_pdf(str(Path("eserciziario_example.pdf").resolve())))
