#!/usr/bin/env python3
"""
ClaudioTutoring — Golden Template Eserciziario AI (Code Interpreter).

LOCKED LAYOUT = catalog "scheda di esercizi svolti" (style-mock.pdf), with AMBER accents
so AI books differ from the shop catalog (green) while keeping the same format.

Format rules (do not invent a new design):
1) Header strip: CLAUDIOTUTORING • {Materia} {Argomento}
2) Eyebrow: SCHEDA DI ESERCIZI SVOLTI • LIVELLO UNIVERSITARIO
3) Brand wordmark CLAUDIOTUTORING
4) Title + short blurb
5) PARTE 1: Tracce degli Esercizi
   - One shared instruction paragraph
   - Optional Livello 1 / 2 / 3 headers (if crescente)
   - Dense numbered traces: "1. " then the FULL math object (function/series/integral/…)
   - NEVER write only "Determina tutte le primitive." without the integral/function
6) Page break, then PARTE 2 / SOLUZIONI PASSO PASSO
   - Soluzione N with real intermediate math + final result formula
7) Footer: Dispensa didattica … Pagina N
8) White paper, graphite text, amber rules/accents only

Libraries: reportlab, matplotlib, numpy, pillow.
No TeX Live — use matplotlib mathtext via render_math().
"""

from __future__ import annotations

import re
from io import BytesIO
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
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

# --- Amber accents (AI section) + catalog graphite text ---
AMBER = colors.HexColor("#D97706")
AMBER_ACCENT = colors.HexColor("#F59E0B")
AMBER_SOFT = colors.HexColor("#FFFBEB")
GRAPHITE = colors.HexColor("#15171C")
MUTED = colors.HexColor("#4B5563")
RULE = colors.HexColor("#E8E0D4")
CONTENT_W = 182 * mm


def build_styles():
    base = getSampleStyleSheet()
    return {
        "kicker": ParagraphStyle(
            "kicker",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8,
            textColor=AMBER,
            spaceAfter=2,
        ),
        "eyebrow": ParagraphStyle(
            "eyebrow",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            textColor=AMBER_ACCENT,
            letterSpacing=0.6,
            spaceAfter=6,
        ),
        "brand": ParagraphStyle(
            "brand",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=18,
            textColor=GRAPHITE,
            spaceAfter=4,
        ),
        "title": ParagraphStyle(
            "title",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=13,
            textColor=GRAPHITE,
            leading=16,
            spaceAfter=3,
        ),
        "blurb": ParagraphStyle(
            "blurb",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            textColor=MUTED,
            leading=11,
            spaceAfter=8,
            alignment=TA_JUSTIFY,
        ),
        "part": ParagraphStyle(
            "part",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=AMBER,
            spaceBefore=4,
            spaceAfter=5,
        ),
        "instr": ParagraphStyle(
            "instr",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            textColor=GRAPHITE,
            leading=11,
            spaceAfter=6,
            alignment=TA_JUSTIFY,
        ),
        "livello": ParagraphStyle(
            "livello",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=GRAPHITE,
            spaceBefore=7,
            spaceAfter=4,
        ),
        "num": ParagraphStyle(
            "num",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=AMBER,
            leading=12,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            textColor=GRAPHITE,
            leading=11.5,
            alignment=TA_JUSTIFY,
        ),
        "sol_title": ParagraphStyle(
            "sol_title",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=AMBER,
            spaceBefore=3,
            spaceAfter=2,
        ),
        "result_label": ParagraphStyle(
            "result_label",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            textColor=MUTED,
            spaceBefore=2,
            spaceAfter=1,
        ),
        "math_fallback": ParagraphStyle(
            "math_fallback",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            textColor=GRAPHITE,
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


def render_math(
    expr: str,
    *,
    fontsize: float = 11,
    dpi: int = 180,
    max_width_mm: float = 155,
    align: str = "LEFT",
) -> Flowable:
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
            0.0 if align == "LEFT" else 0.5,
            0.5,
            display,
            fontsize=fontsize,
            color="#15171C",
            ha="left" if align == "LEFT" else "center",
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
            pad_inches=0.03,
        )
        plt.close(fig)
        buf.seek(0)
        from PIL import Image as PILImage

        im = PILImage.open(buf)
        pw, ph = im.size
        max_w = float(max_width_mm * mm)
        scale = min(1.0, max_w / float(pw)) if pw else 1.0
        draw_w, draw_h = pw * scale, ph * scale
        max_h = float(20 * mm)
        if draw_h > max_h:
            s2 = max_h / draw_h
            draw_w *= s2
            draw_h *= s2
        out = BytesIO()
        im.save(out, format="PNG")
        out.seek(0)
        img = Image(out, width=draw_w, height=draw_h)
        img.hAlign = align
        return img
    except Exception:
        try:
            plt.close("all")
        except Exception:
            pass
        safe = raw.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        return Paragraph(safe, build_styles()["math_fallback"])


def header_scheda(
    styles,
    *,
    subject: str,
    topic: str,
    title: str,
    blurb: str,
    exercise_count: int,
):
    """Catalog-style cover header with amber accents."""
    return [
        Paragraph(
            f"CLAUDIOTUTORING • {subject} {topic}",
            styles["kicker"],
        ),
        Paragraph(
            "SCHEDA DI ESERCIZI SVOLTI • LIVELLO UNIVERSITARIO",
            styles["eyebrow"],
        ),
        Paragraph("CLAUDIOTUTORING", styles["brand"]),
        Paragraph(title, styles["title"]),
        Paragraph(
            blurb
            or f"Raccolta di {exercise_count} esercizi originali con tracce e svolgimenti separati.",
            styles["blurb"],
        ),
    ]


def livello_header(styles, text: str):
    return Paragraph(text, styles["livello"])


def trace_row(styles, number: int, math_expr: str, note_html: str | None = None):
    """
    Dense catalog line: '1.' + full formula (required).
    Optional short note after the formula — never replace the formula.
    """
    num = Paragraph(f"{number}.", styles["num"])
    math_flow = render_math(math_expr, fontsize=10.5, max_width_mm=160, align="LEFT")
    rows = [[num, math_flow]]
    if note_html:
        rows.append(["", Paragraph(note_html, styles["body"])])
    t = Table(rows, colWidths=[10 * mm, CONTENT_W - 10 * mm])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 2),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return KeepTogether([t])


def solution_block(
    styles,
    number: int,
    title: str,
    steps_html: list[str],
    result_math: str | None = None,
    extra_math: list[str] | None = None,
):
    """Catalog-style solution: title, numbered prose steps, then Risultato with formula."""
    parts: list = [
        Paragraph(f"Soluzione {number} — {title}", styles["sol_title"]),
    ]
    for i, step in enumerate(steps_html, start=1):
        parts.append(Paragraph(f"{i}. {step}", styles["body"]))
    for expr in extra_math or []:
        parts.append(render_math(expr, fontsize=10, max_width_mm=160, align="LEFT"))
        parts.append(Spacer(1, 1.2 * mm))
    if result_math:
        parts.append(Paragraph("Risultato", styles["result_label"]))
        # Soft amber result strip (only accent — not a big card farm)
        result = Table(
            [[render_math(result_math, fontsize=11, max_width_mm=165, align="LEFT")]],
            colWidths=[CONTENT_W],
        )
        result.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), AMBER_SOFT),
                    ("BOX", (0, 0), (-1, -1), 0.5, AMBER_ACCENT),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ("LINEBEFORE", (0, 0), (0, -1), 2.2, AMBER),
                ]
            )
        )
        parts.append(result)
    parts.append(Spacer(1, 3.5 * mm))
    return KeepTogether(parts)


def add_page_decor(canvas, doc):
    canvas.saveState()
    # Amber top rule (AI accent)
    canvas.setStrokeColor(AMBER)
    canvas.setLineWidth(1.4)
    canvas.line(14 * mm, A4[1] - 11 * mm, A4[0] - 14 * mm, A4[1] - 11 * mm)
    canvas.setStrokeColor(RULE)
    canvas.setLineWidth(0.5)
    canvas.line(14 * mm, 12 * mm, A4[0] - 14 * mm, 12 * mm)
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(
        14 * mm,
        7 * mm,
        "Dispensa didattica ad uso esclusivo degli studenti – ClaudioTutoring",
    )
    canvas.drawRightString(A4[0] - 14 * mm, 7 * mm, f"Pagina {doc.page}")
    canvas.restoreState()


def build_example_pdf(output_path: str = "/mnt/data/eserciziario_claudiotutoring.pdf") -> str:
    """Minimal catalog-format example. Real runs fill CONTENT the same way."""
    styles = build_styles()
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
    )
    story = []
    story.extend(
        header_scheda(
            styles,
            subject="Analisi Matematica 1",
            topic="Integrali per parti",
            title="Integrali per parti – Analisi Matematica I",
            blurb=(
                "Raccolta di 3 esercizi a difficoltà crescente, con tracce e "
                "svolgimenti separati (stile scheda ClaudioTutoring, accenti amber)."
            ),
            exercise_count=3,
        )
    )
    story.append(Paragraph("PARTE 1: Tracce degli Esercizi", styles["part"]))
    story.append(
        Paragraph(
            "Per ogni integrale indica quale fattore derivi e quale integri. "
            "Negli indefiniti includi la costante C.",
            styles["instr"],
        )
    )
    story.append(livello_header(styles, "Livello 1 — Scelta dei fattori"))
    story.append(trace_row(styles, 1, r"\int x\,e^{x}\,dx"))
    story.append(trace_row(styles, 2, r"\int x\sin(2x)\,dx"))
    story.append(livello_header(styles, "Livello 2"))
    story.append(trace_row(styles, 3, r"\int \arctan x\,dx"))

    story.append(PageBreak())
    story.append(Paragraph("SOLUZIONI PASSO PASSO", styles["part"]))
    story.append(
        solution_block(
            styles,
            1,
            "Esponenziale e polinomio",
            [
                "Poniamo u = x e dv = e^x dx, quindi du = dx e v = e^x.",
                "La formula per parti dà xe^x − ∫ e^x dx.",
            ],
            result_math=r"xe^{x}-e^{x}+C",
        )
    )
    story.append(
        solution_block(
            styles,
            2,
            "Seno con argomento 2x",
            [
                "u = x, dv = sin(2x) dx ⇒ du = dx, v = −cos(2x)/2.",
                "Si ottiene −(x/2)cos(2x) + (1/2)∫ cos(2x) dx.",
            ],
            result_math=r"-\frac{x}{2}\cos(2x)+\frac{1}{4}\sin(2x)+C",
        )
    )
    story.append(
        solution_block(
            styles,
            3,
            "Arcotangente",
            [
                "u = arctan x, dv = dx ⇒ du = dx/(1+x^2), v = x.",
                "Resta x arctan x − ∫ x/(1+x^2) dx; con t = 1+x^2 si integra (1/2)ln t.",
            ],
            result_math=r"x\arctan x-\frac12\ln(1+x^{2})+C",
        )
    )

    doc.build(story, onFirstPage=add_page_decor, onLaterPages=add_page_decor)
    return output_path


if __name__ == "__main__":
    print("Wrote", build_example_pdf(str(Path("eserciziario_example.pdf").resolve())))
