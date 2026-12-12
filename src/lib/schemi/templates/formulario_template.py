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
Do NOT assume a full LaTeX TeX Live install.

MATH RENDERING (required):
- Prefer matplotlib mathtext → PNG via render_math() / formula_box().
- Use stacked \\frac, proper \\int \\sum \\sqrt, sub/superscripts, vectors.
- Do NOT put raw linear "a/b" plain text in formula boxes when mathtext works.
"""

from __future__ import annotations

import re
from io import BytesIO
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Flowable,
    Image,
    KeepTogether,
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

# Column content width inside formula cards (2-col layout)
COL_WIDTH_MM = 88.0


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


def to_mathtext(expr: str) -> str:
    """
    Normalize brief formulas (LaTeX or Unicode) into matplotlib mathtext.
    Returns content WITHOUT surrounding $...$ — caller wraps.
    """
    s = (expr or "").strip()
    if not s:
        return ""

    # Strip $$ / $ / \( \) wrappers
    s = re.sub(r"^\$\$([\s\S]*)\$\$$", r"\1", s.strip())
    s = re.sub(r"^\$([\s\S]*)\$$", r"\1", s.strip())
    s = re.sub(r"^\\\(([\s\S]*)\\\)$", r"\1", s.strip())
    s = re.sub(r"^\\\[([\s\S]*)\\\]$", r"\1", s.strip())

    # Common Unicode → TeX-ish for mathtext
    repl = {
        "∇": r"\nabla ",
        "∂": r"\partial ",
        "∫": r"\int ",
        "∮": r"\oint ",
        "∑": r"\sum ",
        "∏": r"\prod ",
        "√": r"\sqrt",
        "∞": r"\infty ",
        "π": r"\pi ",
        "θ": r"\theta ",
        "φ": r"\phi ",
        "ϕ": r"\varphi ",
        "ψ": r"\psi ",
        "ω": r"\omega ",
        "α": r"\alpha ",
        "β": r"\beta ",
        "γ": r"\gamma ",
        "δ": r"\delta ",
        "ε": r"\varepsilon ",
        "μ": r"\mu ",
        "ρ": r"\rho ",
        "σ": r"\sigma ",
        "τ": r"\tau ",
        "λ": r"\lambda ",
        "Δ": r"\Delta ",
        "Σ": r"\Sigma ",
        "Ω": r"\Omega ",
        "·": r"\cdot ",
        "×": r"\times ",
        "≤": r"\leq ",
        "≥": r"\geq ",
        "≠": r"\neq ",
        "≈": r"\approx ",
        "→": r"\rightarrow ",
        "⇒": r"\Rightarrow ",
        "∈": r"\in ",
        "±": r"\pm ",
        "°": r"^\circ ",
        "₀": r"_0",
        "₁": r"_1",
        "₂": r"_2",
        "₃": r"_3",
        "₄": r"_4",
        "⁵": r"^5",
        "²": r"^2",
        "³": r"^3",
        "⁴": r"^4",
        "ε₀": r"\varepsilon_0 ",
        "μ₀": r"\mu_0 ",
    }
    # Longer keys first
    for k in sorted(repl.keys(), key=len, reverse=True):
        s = s.replace(k, repl[k])

    # \vec{E} style already ok; bare vector arrows E⃗
    s = s.replace("⃗", r"\vec ")

    # Parenthesized (num)/(den) → \frac when no \frac yet (safe heuristic only)
    if r"\frac" not in s and "/" in s:
        s = re.sub(
            r"\(([^()]{1,48})\)\s*/\s*\(([^()]{1,48})\)",
            r"\\frac{\1}{\2}",
            s,
        )

    # Commands mathtext often lacks → soften
    soft = {
        r"\mathrm": r"\mathrm",
        r"\mathbf": r"\mathbf",
        r"\boldsymbol": r"\mathbf",
        r"\leqslant": r"\leq",
        r"\geqslant": r"\geq",
        r"\varepsilon": r"\varepsilon",
        r"\varphi": r"\varphi",
        r"\overrightarrow": r"\vec",
        r"\displaystyle": "",
        r"\limits": "",
        r"\left": "",
        r"\right": "",
        r"\,": r"\,",
        r"\;": " ",
        r"\!": "",
    }
    for a, b in soft.items():
        s = s.replace(a, b)

    # Collapse whitespace
    s = re.sub(r"[ \t]+", " ", s).strip()
    return s


def render_math(
    expr: str,
    *,
    fontsize: float = 11,
    dpi: int = 200,
    max_width_mm: float = COL_WIDTH_MM - 8,
) -> Flowable:
    """
    Render formula with matplotlib mathtext (stacked fractions, integrals, …).
    Falls back to a centered Paragraph if mathtext fails.
    """
    raw = (expr or "").strip()
    mt = to_mathtext(raw)
    if not mt:
        return Paragraph("—", build_styles()["formula"])

    # Already wrapped?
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
            color="#101F19",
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
        max_w = float(max_width_mm * mm)
        scale = min(1.0, max_w / float(pw)) if pw else 1.0
        draw_w = pw * scale
        draw_h = ph * scale
        max_h = float(18 * mm)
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
        safe = (
            raw.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
        )
        return Paragraph(safe, build_styles()["formula"])


def formula_box(
    styles,
    title: str,
    math_expr: str,
    condition: str | None = None,
    *,
    fontsize: float = 11,
):
    """Compact green formula card with professional mathtext rendering."""
    math_flow = render_math(math_expr, fontsize=fontsize)
    rows = [[Paragraph(title, styles["ftitle"])], [math_flow]]
    if condition:
        rows.append([Paragraph(condition, styles["cond"])])
    t = Table(rows, colWidths=[COL_WIDTH_MM * mm])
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
                ("ALIGN", (0, 1), (-1, 1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    return KeepTogether([t, Spacer(1, 1.6 * mm)])


def def_box(styles, title: str, body_html: str):
    label = Paragraph(f"DEFINIZIONE · {title}", styles["label"])
    body = Paragraph(body_html, styles["body"])
    t = Table([[label], [body]], colWidths=[COL_WIDTH_MM * mm])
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
    return KeepTogether([t, Spacer(1, 1.6 * mm)])


def note_box(styles, body_html: str):
    label = Paragraph(
        "NOTA",
        ParagraphStyle("nl", parent=styles["label"], textColor=colors.HexColor("#8A5A10")),
    )
    body = Paragraph(body_html, styles["body"])
    t = Table([[label], [body]], colWidths=[COL_WIDTH_MM * mm])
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
    return KeepTogether([t, Spacer(1, 1.6 * mm)])


def two_column_table(left_flowables, right_flowables, gap_mm: float = 4.0):
    """Pack two columns of KeepTogether blocks — preferred layout."""
    left = left_flowables if left_flowables else [Spacer(1, 1)]
    right = right_flowables if right_flowables else [Spacer(1, 1)]
    col_w = (A4[0] - 20 * mm - gap_mm * mm) / 2.0
    t = Table([[left, right]], colWidths=[col_w, col_w])
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return t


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
    Minimal example showing permanent layout + mathtext formulas.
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

    left = [
        Paragraph("1. Elettrostatica", styles["section"]),
        formula_box(
            styles,
            "Legge di Coulomb",
            r"F = \frac{1}{4\pi\varepsilon_0}\frac{q_1 q_2}{r^2}",
            "cariche puntiformi",
        ),
        formula_box(
            styles,
            "Campo elettrico",
            r"\vec{E} = \frac{1}{4\pi\varepsilon_0}\frac{q}{r^2}\hat{r}",
        ),
    ]
    right = [
        Paragraph("2. Identità", styles["section"]),
        formula_box(
            styles,
            "Identità di Eulero",
            r"e^{i\pi}+1=0",
        ),
        formula_box(
            styles,
            "Teorema di Gauss",
            r"\oint_S \vec{E}\cdot d\vec{A} = \frac{Q_{\mathrm{enc}}}{\varepsilon_0}",
        ),
        note_box(styles, "Usa render_math / formula_box per tutte le formule."),
    ]
    story.append(two_column_table(left, right))

    doc.build(story, onFirstPage=add_page_number, onLaterPages=add_page_number)

    try:
        from pypdf import PdfReader  # type: ignore

        n = len(PdfReader(output_path).pages)
        if n < 1 or n > 2:
            raise RuntimeError(f"Page count must be 1–2, got {n}")
    except ImportError:
        pass

    return output_path


if __name__ == "__main__":
    path = build_example_pdf(str(Path("formulario_example.pdf").resolve()))
    print("Wrote", path)
