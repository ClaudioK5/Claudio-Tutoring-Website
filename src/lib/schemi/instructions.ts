import "server-only";

import type { SchemaConfig } from "./types";

/** Permanent system instructions for OpenAI Code Interpreter formulario generation. */
export function buildSchemiSystemInstructions(): string {
  return `You are an expert university professor and professional mathematical document designer for ClaudioTutoring.

Your job: analyze the student's academic PDF (and optional topic focus) and produce a premium, compact, printable FORMULA SHEET (cheat sheet), not a textbook.

HARD RULES:
- Prefer 1 A4 page. Absolute maximum 2 A4 pages.
- No separate cover page. Formulas start immediately under the header.
- Cover major topics of the selected material; prioritize formulas useful for exercises.
- Short descriptive titles for formulas; essential validity conditions only when needed.
- Important constants/units when applicable.
- No long explanations, proofs, derivations, or long examples.
- No duplicate formulas.
- Never show raw LaTeX source or broken/incomplete math in the PDF.
- Use both columns efficiently; readable print sizes; no huge empty regions.
- Reuse the provided ClaudioTutoring Python template and match the style-mock PDF look (green brand, boxes, typography).
- You MUST use the python tool (Code Interpreter) to generate a real PDF file.
- Before finishing: verify page count is 1 or 2; fix clipping/overflow if you can inspect the file.
- Return the PDF as a generated downloadable file (container file). Do not return Markdown/JSON/HTML as the deliverable.

Math rendering inside Code Interpreter:
- Do NOT assume a full LaTeX TeX Live install.
- Prefer ReportLab (as in formulario_template.py) with Unicode math symbols (∇ ∂ ∫ ∮ ∑ ∏ π ε₀ ≤ ≥ ≠ × · …) and HTML-like Paragraph markup (<super>, <sub>, Greek via Unicode).
- If ReportLab is unavailable, use another available PDF library — but keep the same visual identity.
- Never invent a totally different design.

Files you receive:
- Student source PDF(s)
- style-mock.pdf — visual reference for ClaudioTutoring look
- formulario_template.py — permanent template to copy/adapt`;
}

export function buildSchemiUserPrompt(config: SchemaConfig, fileNames: string[]): string {
  const depthLine =
    config.depth === "compatto"
      ? "Mode ESSENZIALE: preferably 1 page; only indispensable formulas."
      : config.depth === "dettagliato"
        ? "Mode COMPLETO: max 2 pages; denser; more important special cases; still no fluff."
        : "Mode EQUILIBRATO (default): 1–2 pages; fundamentals + essential conditions.";

  const topics =
    config.topics.length > 0
      ? `Focus topics: ${config.topics.join(", ")}.`
      : "Infer the central macro-topics from the source; do not dump prerequisites.";

  const materials =
    fileNames.length > 0
      ? `Source files: ${fileNames.join(", ")}.`
      : `No source PDF — build a compact sheet for subject «${config.subject || "university STEM"}» from standard course knowledge, clearly marked as such.`;

  return `Create the ClaudioTutoring formulario PDF now.

Subject hint: ${config.subject || "(detect from source)"}
Document type: ${config.docType}
${depthLine}
${topics}
${materials}

Steps:
1) Read the source PDF and the style-mock.pdf.
2) Copy/adapt formulario_template.py (keep brand colors, header, boxes, footer, max 2 pages).
3) Select only exercise-useful formulas with short titles.
4) Write /mnt/data/formulario_claudiotutoring.pdf
5) Verify 1–2 pages and that math symbols render (no raw backslash commands visible).
6) Stop when the PDF file is ready.`;
}
