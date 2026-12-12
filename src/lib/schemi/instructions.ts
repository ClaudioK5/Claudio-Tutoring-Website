import "server-only";

import type { SchemaConfig } from "./types";
import type { FormulaBrief } from "./extract-brief";

/** Permanent system instructions for OpenAI Code Interpreter formulario generation. */
export function buildSchemiSystemInstructions(): string {
  return `You are an expert university professor and professional mathematical document designer for ClaudioTutoring.

You receive a COMPACT FORMULA BRIEF (JSON) already extracted from the student's material.
You do NOT need to re-read a large source PDF. Trust the brief.

Your job: turn that brief into a premium, compact, printable FORMULA SHEET PDF (cheat sheet).

HARD RULES:
- Prefer 1 A4 page. Absolute maximum 2 A4 pages (honor brief.pageTarget when possible).
- No separate cover page. Formulas start immediately under the header.
- Use ONLY content from the brief (do not invent major new topics).
- Short descriptive titles; conditions only when present in the brief.
- No long explanations, proofs, or examples.
- No duplicate formulas.
- Never show raw broken math. Prefer Unicode symbols (∇ ∂ ∫ ∑ π ε₀ × ·) in ReportLab Paragraphs.
- Use both columns efficiently; readable print sizes.
- Reuse formulario_template.py and match style-mock.pdf (green brand, boxes, typography).
- You MUST use the python tool (Code Interpreter) to generate a real PDF file at /mnt/data/formulario_claudiotutoring.pdf
- Before finishing: verify page count is 1 or 2.
- Return the PDF as a generated downloadable file. Do not return Markdown/JSON/HTML as the deliverable.

Math in Code Interpreter:
- Do NOT assume full LaTeX TeX Live.
- Prefer ReportLab + Unicode as in the template.
- Never invent a totally different design.

Files you receive:
- formula-brief.json — the academic content to typeset
- style-mock.pdf — visual reference
- formulario_template.py — permanent template to copy/adapt`;
}

export function buildSchemiUserPromptFromBrief(
  config: SchemaConfig,
  brief: FormulaBrief,
): string {
  const depthLine =
    config.depth === "compatto"
      ? "Mode ESSENZIALE: preferably 1 page."
      : config.depth === "dettagliato"
        ? "Mode COMPLETO: denser, max 2 pages."
        : "Mode EQUILIBRATO: 1–2 pages.";

  return `Create the ClaudioTutoring formulario PDF from formula-brief.json now.

${depthLine}
Doc type hint: ${config.docType}
Brief title: ${brief.title}
Subject: ${brief.subject}
Target pages: ${brief.pageTarget}

Steps:
1) Read formula-brief.json, style-mock.pdf, and formulario_template.py.
2) Copy/adapt the Python template (keep brand colors, header, boxes, footer).
3) Typeset ALL brief sections/formulas compactly (2 columns). Drop lowest-priority notes only if needed to stay ≤2 pages.
4) Write /mnt/data/formulario_claudiotutoring.pdf
5) Verify 1–2 pages and stop.`;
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
