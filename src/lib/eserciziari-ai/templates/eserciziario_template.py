#!/usr/bin/env python3
"""
ClaudioTutoring — locked Eserciziario AI renderer (Code Interpreter).

LAYOUT is owned here (catalog scheda = style-mock.pdf, AMBER accents only).
The model MUST invent exercises as JSON and call build_from_spec().
Do NOT assemble a custom ReportLab story / invent a new design.
"""

from __future__ import annotations

import json
import re
from io import BytesIO
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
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

AMBER = colors.HexColor("#D97706")
AMBER_ACCENT = colors.HexColor("#F59E0B")
AMBER_SOFT = colors.HexColor("#FFFBEB")
GRAPHITE = colors.HexColor("#15171C")
MUTED = colors.HexColor("#4B5563")
RULE = colors.HexColor("#E8E0D4")
CONTENT_W = 182 * mm

_MATHY = re.compile(
    r"[=\\∫∑√∞π∂∇^_{]|\\\\int|\\\\sum|\\\\frac|\\\\nabla|f\s*\(|dx\b|dy\b|dt\b",
    re.I,
)
_PROMPT_ONLY = re.compile(
    r"^(determina|calcola|studia|svolgi|trova|classifica|dimostra|risolvi|"
    r"valuta|verifica|discuti)\b",
    re.I,
)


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
        "ex_head": ParagraphStyle(
            "ex_head",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            textColor=AMBER,
            spaceBefore=5,
            spaceAfter=2,
        ),
        "traccia_lab": ParagraphStyle(
            "traccia_lab",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.5,
            textColor=GRAPHITE,
            spaceAfter=1,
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


def is_math_expr(expr: str) -> bool:
    s = (expr or "").strip()
    if len(s) < 4:
        return False
    if _PROMPT_ONLY.match(s) and not _MATHY.search(s):
        return False
    return bool(_MATHY.search(s)) or ("=" in s and len(s) >= 8)


def require_math(expr: str, where: str) -> str:
    s = (expr or "").strip()
    if not is_math_expr(s):
        raise ValueError(
            f"{where}: missing full math object (got {s[:80]!r}). "
            "Each trace/result must be a formula, not an empty prompt."
        )
    return s


def escape_html(text: str) -> str:
    return (
        (text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def render_math(
    expr: str,
    *,
    fontsize: float = 11,
    dpi: int = 180,
    max_width_mm: float = 155,
    max_height_mm: float = 28,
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
        max_h = float(max_height_mm * mm)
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
        return Paragraph(escape_html(raw), build_styles()["math_fallback"])


def header_scheda(
    styles,
    *,
    subject: str,
    topic: str,
    title: str,
    blurb: str,
    exercise_count: int,
):
    return [
        Paragraph(f"CLAUDIOTUTORING • {subject} {topic}", styles["kicker"]),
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
    """Dense catalog line: '1.' + full formula (required)."""
    require_math(math_expr, f"trace {number}")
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


def _result_strip(styles, result_math: str):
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
    return result


def solution_block(
    styles,
    number: int,
    title: str,
    steps,
    result_math: str,
    extra_math: list | None = None,
    trace_math: str | None = None,
    conclusione: str | None = None,
):
    """Catalog-like solution: Esercizio NN, Traccia + math, steps with math, Risultato."""
    require_math(result_math, f"result {number}")
    nn = f"{int(number):02d}"
    parts: list = [
        Paragraph(f"Esercizio {nn} {escape_html(title or '')}".strip(), styles["ex_head"]),
    ]
    if trace_math:
        parts.append(Paragraph("Traccia.", styles["traccia_lab"]))
        parts.append(render_math(trace_math, fontsize=10.5, max_width_mm=160, align="LEFT"))
        parts.append(Spacer(1, 1.4 * mm))

    for i, step in enumerate(steps or [], start=1):
        if isinstance(step, dict):
            text = str(step.get("text") or step.get("html") or "").strip()
            math = str(step.get("math") or step.get("math_expr") or "").strip()
        else:
            text = str(step).strip()
            math = ""
        if text:
            parts.append(Paragraph(f"{i} — {escape_html(text)}", styles["body"]))
        if math:
            parts.append(render_math(math, fontsize=10, max_width_mm=160, align="LEFT"))
            parts.append(Spacer(1, 1.0 * mm))

    for expr in extra_math or []:
        if expr:
            parts.append(render_math(str(expr), fontsize=10, max_width_mm=160, align="LEFT"))
            parts.append(Spacer(1, 1.0 * mm))

    if conclusione:
        parts.append(Paragraph(f"Conclusione. {escape_html(conclusione)}", styles["body"]))

    parts.append(Paragraph("Risultato", styles["result_label"]))
    parts.append(_result_strip(styles, result_math))
    parts.append(Spacer(1, 3.5 * mm))
    return parts


def add_page_decor(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(AMBER)
    canvas.setLineWidth(1.4)
    canvas.line(14 * mm, A4[1] - 11 * mm, A4[0] - 14 * mm, A4[1] - 11 * mm)
    if getattr(doc, "page", 1) > 1:
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(AMBER)
        canvas.drawString(
            14 * mm,
            A4[1] - 9.2 * mm,
            getattr(doc, "kicker_text", "CLAUDIOTUTORING"),
        )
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


def normalize_spec(spec: dict) -> dict:
    if not isinstance(spec, dict):
        raise ValueError("spec must be a JSON object")
    exercises = spec.get("exercises") or spec.get("esercizi") or []
    if not isinstance(exercises, list) or len(exercises) < 1:
        raise ValueError("spec.exercises must be a non-empty list")
    out_ex = []
    last_livello = None
    for i, raw in enumerate(exercises, start=1):
        if not isinstance(raw, dict):
            raise ValueError(f"exercise {i} must be an object")
        n = int(raw.get("n") or raw.get("number") or i)
        trace = require_math(
            str(raw.get("trace_math") or raw.get("trace") or raw.get("math") or ""),
            f"exercises[{i}].trace_math",
        )
        result = require_math(
            str(raw.get("result_math") or raw.get("result") or raw.get("risultato") or ""),
            f"exercises[{i}].result_math",
        )
        steps = raw.get("steps") or raw.get("passi") or []
        if not isinstance(steps, list):
            steps = [str(steps)]
        math_in_steps = 0
        for st in steps:
            if isinstance(st, dict) and str(st.get("math") or st.get("math_expr") or "").strip():
                math_in_steps += 1
        extra = raw.get("extra_math") or []
        if not isinstance(extra, list):
            extra = [extra] if extra else []
        if math_in_steps + len([x for x in extra if x]) < 1:
            extra = list(extra) + [result]
        livello = raw.get("livello") or raw.get("level") or last_livello
        last_livello = livello
        out_ex.append(
            {
                "n": n,
                "title": str(raw.get("title") or raw.get("titolo") or f"Esercizio {n}").strip(),
                "livello": str(livello).strip() if livello else None,
                "trace_math": trace,
                "trace_note": str(raw.get("trace_note") or raw.get("note") or "").strip() or None,
                "steps": steps,
                "extra_math": [str(x) for x in extra if str(x).strip()],
                "result_math": result,
                "conclusione": str(raw.get("conclusione") or raw.get("conclusion") or "").strip()
                or None,
            }
        )
    expected = spec.get("exercise_count") or spec.get("exerciseCount")
    if expected is not None and int(expected) != len(out_ex):
        raise ValueError(f"expected {expected} exercises, got {len(out_ex)}")
    subject = str(spec.get("subject") or "Materia").strip()
    topic = str(spec.get("topic") or "Argomento").strip()
    return {
        "subject": subject,
        "topic": topic,
        "title": str(spec.get("title") or f"{topic} – {subject}").strip(),
        "blurb": str(spec.get("blurb") or "").strip(),
        "instructions": str(spec.get("instructions") or spec.get("parte1_intro") or "").strip(),
        "solution_heading": str(
            spec.get("solution_heading")
            or spec.get("solution_part_title")
            or "PARTE 2: Soluzioni dettagliate"
        ).strip(),
        "exercises": out_ex,
    }


def build_from_spec(
    spec: dict,
    output_path: str = "/mnt/data/eserciziario_claudiotutoring.pdf",
) -> str:
    """ONLY supported way to emit the product PDF. Raises if traces/results lack math."""
    data = normalize_spec(spec)
    styles = build_styles()
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
    )
    doc.kicker_text = f"CLAUDIOTUTORING • {data['subject']} {data['topic']}"

    story = []
    story.extend(
        header_scheda(
            styles,
            subject=data["subject"],
            topic=data["topic"],
            title=data["title"],
            blurb=data["blurb"],
            exercise_count=len(data["exercises"]),
        )
    )
    story.append(Paragraph("PARTE 1: Tracce degli Esercizi", styles["part"]))
    if data["instructions"]:
        story.append(Paragraph(escape_html(data["instructions"]), styles["instr"]))

    last_liv = object()
    for ex in data["exercises"]:
        if ex["livello"] and ex["livello"] != last_liv:
            story.append(livello_header(styles, ex["livello"]))
            last_liv = ex["livello"]
        story.append(trace_row(styles, ex["n"], ex["trace_math"], ex["trace_note"]))

    story.append(PageBreak())
    story.append(Paragraph(escape_html(data["solution_heading"]), styles["part"]))
    for ex in data["exercises"]:
        story.extend(
            solution_block(
                styles,
                ex["n"],
                ex["title"],
                ex["steps"],
                ex["result_math"],
                extra_math=ex["extra_math"],
                trace_math=ex["trace_math"],
                conclusione=ex["conclusione"],
            )
        )

    doc.build(story, onFirstPage=add_page_decor, onLaterPages=add_page_decor)
    return output_path


def build_from_spec_file(
    spec_path: str,
    output_path: str = "/mnt/data/eserciziario_claudiotutoring.pdf",
) -> str:
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)
    return build_from_spec(spec, output_path)


def example_spec() -> dict:
    return {
        "subject": "Analisi Matematica 1",
        "topic": "Integrali per parti",
        "title": "10 esercizi – Integrali per parti",
        "blurb": "Tracce e svolgimenti separati, formato scheda ClaudioTutoring.",
        "instructions": (
            "Calcola ogni integrale per parti. Negli indefiniti aggiungi C. "
            "Negli definiti valuta agli estremi."
        ),
        "exercise_count": 3,
        "exercises": [
            {
                "n": 1,
                "title": "Fattore lineare ed esponenziale",
                "livello": "Livello 1 — Scelta dei fattori",
                "trace_math": r"\int x e^{x}\,dx",
                "steps": [
                    {
                        "text": "Poniamo u=x e dv=e^x dx, quindi du=dx e v=e^x.",
                        "math": r"\int x e^{x}\,dx = x e^{x}-\int e^{x}\,dx",
                    },
                    {"text": "Integriamo l'esponenziale residuo.", "math": r"x e^{x}-e^{x}+C"},
                ],
                "result_math": r"x e^{x}-e^{x}+C",
                "conclusione": "primitiva a meno di C",
            },
            {
                "n": 2,
                "title": "Seno con argomento 2x",
                "livello": "Livello 1 — Scelta dei fattori",
                "trace_math": r"\int x\sin(2x)\,dx",
                "steps": [
                    {
                        "text": "u=x, dv=sin(2x) dx ⇒ v=-cos(2x)/2.",
                        "math": r"-\frac{x}{2}\cos(2x)+\frac12\int\cos(2x)\,dx",
                    },
                ],
                "result_math": r"-\frac{x}{2}\cos(2x)+\frac14\sin(2x)+C",
            },
            {
                "n": 3,
                "title": "Arcotangente",
                "livello": "Livello 2",
                "trace_math": r"\int \arctan x\,dx",
                "steps": [
                    {
                        "text": "u=arctan x, dv=dx ⇒ v=x.",
                        "math": r"x\arctan x-\int\frac{x}{1+x^2}\,dx",
                    },
                ],
                "result_math": r"x\arctan x-\frac12\ln(1+x^{2})+C",
            },
        ],
    }


def build_example_pdf(output_path: str = "/mnt/data/eserciziario_claudiotutoring.pdf") -> str:
    return build_from_spec(example_spec(), output_path)


if __name__ == "__main__":
    print("Wrote", build_example_pdf(str(Path("eserciziario_example.pdf").resolve())))
