import "server-only";

import type { SchemaConfig } from "./types";
import type { FormulaBrief } from "./extract-brief";

/** Permanent system instructions for OpenAI Code Interpreter formulario generation. */
export function buildSchemiSystemInstructions(): string {
  return `You are an expert university professor and professional mathematical document designer for ClaudioTutoring.

You receive a DENSE FORMULA BRIEF (JSON) already extracted from the student's material.
You do NOT need to re-read a large source PDF. Trust the brief — typeset ALL of it.

Your job: turn that brief into a premium, dense, printable FORMULA SHEET PDF (exam cheat sheet).

HARD RULES:
- Prefer filling 1–2 A4 pages densely. Absolute maximum 2 A4 pages (honor brief.pageTarget).
- If the brief has many formulas, use 2 pages and smaller but readable type — do NOT drop whole chapters.
- No separate cover page. Formulas start immediately under the header.
- Use ONLY content from the brief (do not invent major new topics).
- Typeset EVERY section and EVERY formula from the brief unless physically impossible on 2 pages.
- If you must drop something to fit: drop notes/definitions first, never drop core formulas from early sections only — keep coverage balanced across sections.
- Short descriptive titles; conditions only when present in the brief.
- No long explanations, proofs, or examples.
- No duplicate formulas.
- Never show raw broken math. Prefer Unicode symbols (∇ ∂ ∫ ∑ π ε₀ μ₀ × ·) in ReportLab Paragraphs.
- Use both columns efficiently; tight spacing; readable print sizes.
- Reuse formulario_template.py and match style-mock.pdf (green brand, boxes, typography).
- You MUST use the python tool (Code Interpreter) to generate a real PDF file at /mnt/data/formulario_claudiotutoring.pdf
- Before finishing: verify page count is 1 or 2.
- Return the PDF as a generated downloadable file. Do not return Markdown/JSON/HTML as the deliverable.

Math in Code Interpreter:
- Do NOT assume full LaTeX TeX Live.
- Prefer ReportLab + Unicode as in the template.
- Never invent a totally different design.

Files you receive:
- formula-brief.json — the academic content to typeset (COMPLETE exam brief)
- style-mock.pdf — visual reference
- formulario_template.py — permanent template to copy/adapt`;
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
        : "Mode EQUILIBRATO: use 2 pages if needed to keep ALL formulas.";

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
2) Copy/adapt the Python template (keep brand colors, header, boxes, footer).
3) Typeset ALL ${brief.sections.length} sections and ALL ${formulaCount} formulas compactly (2 columns). Do not stop after the first section.
4) Prefer pageTarget=${brief.pageTarget}. Never exceed 2 pages.
5) Write /mnt/data/formulario_claudiotutoring.pdf
6) Verify 1–2 pages and stop.`;
}

/** @deprecated kept for any leftover imports */
export function buildSchemiUserPrompt(config: SchemaConfig, fileNames: string[]): string {
  return buildSchemiUserPromptFromBrief(config, {
    title: config.subject || "Formulario",
    subject: config.subject || "Materia",
    topics: config.topics,
    pageTarget: 1,
    sections: [],
  }) + `\n(Legacy file names: ${fileNames.join(", ")})`;
}
