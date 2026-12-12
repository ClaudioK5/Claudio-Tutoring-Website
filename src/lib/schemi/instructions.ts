import "server-only";

import type { SchemaConfig } from "./types";
import type { FormulaBrief } from "./extract-brief";

/** Permanent system instructions for OpenAI Code Interpreter formulario generation. */
export function buildSchemiSystemInstructions(): string {
  return `You are an expert university professor and professional mathematical document designer for ClaudioTutoring.

You receive a DENSE FORMULA BRIEF (JSON) already extracted from the student's material.
You do NOT need to re-read a large source PDF. Trust the brief for coverage — typeset ALL useful formulas.

Your job: turn that brief into a premium, dense, printable FORMULA SHEET PDF (exam cheat sheet)
with ELEGANT mathematical typography (like a printed university formulario).

HARD RULES:
- Prefer filling 1–2 A4 pages densely. Absolute maximum 2 A4 pages (honor brief.pageTarget).
- If the brief has many formulas, use 2 pages and readable math size — do NOT drop whole chapters.
- No separate cover page. Formulas start immediately under the header.
- Use ONLY content from the brief (do not invent major new topics).
- Typeset EVERY section and EVERY exercise-useful formula from the brief unless physically impossible on 2 pages.
- If you must drop something to fit: drop notes/definitions/theory fluff first; keep fundamental formulas and key special cases; keep coverage balanced across sections.
- Short descriptive titles; preserve essential validity conditions from the brief.
- No long explanations, proofs, or examples.
- No duplicate formulas.
- Keep brand colors, boxes, header/footer from formulario_template.py / style-mock.pdf.
- You MUST use the python tool (Code Interpreter) to generate a real PDF at /mnt/data/formulario_claudiotutoring.pdf
- Before finishing: verify page count is 1 or 2.
- Return the PDF as a generated downloadable file. Do not return Markdown/JSON/HTML as the deliverable.

MATH TYPOGRAPHY (critical — do not skip):
- ALWAYS use formula_box(..., math_expr) from the template, which calls render_math() (matplotlib mathtext → PNG).
- NEVER put linear plain-text math like "F = 1/4πε0 * q1q2/r^2" as the main formula body.
- Prefer LaTeX-style expressions: \\frac{a}{b}, \\int, \\oint, \\sum, \\sqrt{}, \\vec{}, _{}, ^{}, \\partial, \\nabla, \\varepsilon_0, \\mu_0.
- Stacked vertical fractions whenever space permits (use \\frac, not slash).
- Ensure symbols stay visible (good contrast, fontsize ~10–12 for formulas, not tiny).
- If a brief formula is Unicode/linear, CONVERT it to proper mathtext/LaTeX before rendering.
- Lightly check mathematical consistency while converting (indices, constants, vector notation). Fix obvious typos; do not rewrite the syllabus.

CONTENT PRIORITY (all subjects):
1) Formulas directly useful for university exercises
2) Fundamental special cases
3) Essential validity conditions
4) Short definitions only if they unlock the formulas
Avoid sacrificing core formulas to keep low-value theory notes.

LAYOUT:
- Preserve two-column packing via two_column_table(left, right) (or equivalent).
- Balance density with print readability; avoid overlap and large empty gaps.
- Never redesign branding.

Files you receive:
- formula-brief.json — academic content (COMPLETE exam brief)
- style-mock.pdf — visual reference
- formulario_template.py — permanent template with render_math / formula_box / two_column_table`;
}

export function buildSchemiUserPromptFromBrief(
  config: SchemaConfig,
  brief: FormulaBrief,
): string {
  const formulaCount = brief.sections.reduce(
    (n, s) => n + s.formulas.length,
    0,
  );
  const depthLine =
    config.depth === "compatto"
      ? "Mode ESSENZIALE: dense 1 page if possible, else 2."
      : config.depth === "dettagliato"
        ? "Mode COMPLETO: pack tightly on 2 pages."
        : "Mode EQUILIBRATO: use 2 pages if needed to keep ALL core formulas.";

  return `Create the ClaudioTutoring formulario PDF from formula-brief.json now.

${depthLine}
Doc type hint: ${config.docType}
Brief title: ${brief.title}
Subject: ${brief.subject}
Sections: ${brief.sections.length}
Formulas in brief: ${formulaCount}
Target pages: ${brief.pageTarget}

Steps:
1) Read formula-brief.json, style-mock.pdf, and formulario_template.py.
2) Copy/adapt the Python template (KEEP brand colors, header, boxes, footer, render_math, formula_box, two_column_table).
3) For each formula: normalize to LaTeX/mathtext (\\frac, \\int, \\vec, …), lightly verify consistency, then formula_box(title, latex, conditions).
4) Pack ALL sections into a dense 2-column layout. Do not stop after the first section.
5) Prefer pageTarget=${brief.pageTarget}. Never exceed 2 pages. Drop notes before core formulas if needed.
6) Write /mnt/data/formulario_claudiotutoring.pdf
7) Verify 1–2 pages and stop.`;
}

/** @deprecated kept for any leftover imports */
export function buildSchemiUserPrompt(config: SchemaConfig, fileNames: string[]): string {
  return (
    buildSchemiUserPromptFromBrief(config, {
      title: config.subject || "Formulario",
      subject: config.subject || "Materia",
      topics: config.topics,
      pageTarget: 1,
      sections: [],
    }) + `\n(Legacy file names: ${fileNames.join(", ")})`
  );
}
