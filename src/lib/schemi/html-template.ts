import "server-only";

import { readFileSync } from "fs";
import path from "path";
import katex from "katex";
import type { SchemaBlock, SchemaDocument } from "./types";
import { DEPTH_LABELS, DOC_TYPE_LABELS } from "./types";

let katexCssCache: string | null = null;

function getKatexCss(): string {
  if (katexCssCache) return katexCssCache;
  try {
    katexCssCache = readFileSync(
      path.join(process.cwd(), "node_modules", "katex", "dist", "katex.min.css"),
      "utf8",
    );
  } catch {
    katexCssCache = "";
  }
  return katexCssCache;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Render inline $...$ and display $$...$$ in mixed Italian/math text. */
export function renderMixedMath(text: string): string {
  if (!text) return "";
  const parts: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) {
      parts.push(escapeHtml(text.slice(last, m.index)));
    }
    try {
      if (m[1] != null) {
        parts.push(
          katex.renderToString(m[1].trim(), {
            displayMode: true,
            throwOnError: false,
            strict: "ignore",
          }),
        );
      } else if (m[2] != null) {
        parts.push(
          katex.renderToString(m[2].trim(), {
            displayMode: false,
            throwOnError: false,
            strict: "ignore",
          }),
        );
      }
    } catch {
      parts.push(escapeHtml(m[0]));
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(escapeHtml(text.slice(last)));
  return parts.join("");
}

function renderFormula(latex: string, caption?: string): string {
  let html: string;
  try {
    html = katex.renderToString(latex, {
      displayMode: true,
      throwOnError: false,
      strict: "ignore",
    });
  } catch {
    html = `<code>${escapeHtml(latex)}</code>`;
  }
  return `<div class="sf-formula"><div class="sf-formula-inner">${html}</div>${
    caption ? `<p class="sf-caption">${renderMixedMath(caption)}</p>` : ""
  }</div>`;
}

function renderBlock(block: SchemaBlock): string {
  switch (block.kind) {
    case "heading":
      return `<h${block.level} class="sf-h${block.level}">${renderMixedMath(block.text)}</h${block.level}>`;
    case "paragraph":
      return `<p class="sf-p">${renderMixedMath(block.text)}</p>`;
    case "formula":
      return renderFormula(block.latex, block.caption);
    case "definition":
      return `<div class="sf-box sf-definition"><div class="sf-box-label">Definizione · ${escapeHtml(block.title)}</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "theorem":
      return `<div class="sf-box sf-theorem"><div class="sf-box-label">Teorema · ${escapeHtml(block.title)}</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "note":
      return `<div class="sf-box sf-note"><div class="sf-box-label">Nota</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "example":
      return `<div class="sf-box sf-example"><div class="sf-box-label">${escapeHtml(block.title || "Esempio")}</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "list": {
      const tag = block.ordered ? "ol" : "ul";
      const items = block.items
        .map((it) => `<li>${renderMixedMath(it)}</li>`)
        .join("");
      return `<${tag} class="sf-list">${items}</${tag}>`;
    }
    case "table": {
      const head = block.headers
        .map((h) => `<th>${renderMixedMath(h)}</th>`)
        .join("");
      const body = block.rows
        .map(
          (row) =>
            `<tr>${row.map((c) => `<td>${renderMixedMath(c)}</td>`).join("")}</tr>`,
        )
        .join("");
      return `<div class="sf-table-wrap">${
        block.caption
          ? `<p class="sf-caption">${renderMixedMath(block.caption)}</p>`
          : ""
      }<table class="sf-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    }
    case "constants": {
      const rows = block.items
        .map(
          (it) =>
            `<tr><td class="sf-sym">${renderMixedMath(it.symbol)}</td><td>${renderMixedMath(it.meaning)}</td><td>${escapeHtml(it.unit || "—")}</td></tr>`,
        )
        .join("");
      return `<div class="sf-table-wrap"><table class="sf-table"><thead><tr><th>Simbolo</th><th>Significato</th><th>Unità</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    default:
      return "";
  }
}

const PRINT_CSS = `
:root {
  --sf-ink: #101f19;
  --sf-muted: #4a675c;
  --sf-line: #c9ddd4;
  --sf-accent: #087f5b;
  --sf-accent-deep: #065f46;
  --sf-accent-soft: #e7f6f0;
  --sf-gold: #a8843a;
  --sf-paper: #ffffff;
  --sf-formula-bg: #f3faf7;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: white;
  color: var(--sf-ink);
  font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  font-size: 9.6pt;
  line-height: 1.38;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.sf-page {
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  padding: 11mm 11mm 12mm;
  background: var(--sf-paper);
}

.sf-page.landscape {
  width: 297mm;
  min-height: 210mm;
  padding: 10mm 12mm;
}

.sf-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  border-bottom: 2.5px solid var(--sf-accent);
  padding-bottom: 8px;
  margin-bottom: 10px;
}

.sf-brand {
  font-size: 8pt;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--sf-accent);
}

.sf-meta {
  text-align: right;
  font-size: 7.5pt;
  color: var(--sf-muted);
  line-height: 1.35;
}

.sf-title {
  margin: 3px 0 2px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 16pt;
  font-weight: 700;
  color: var(--sf-ink);
  line-height: 1.15;
}

.sf-subtitle {
  margin: 0;
  font-size: 8.5pt;
  color: var(--sf-muted);
}

.sf-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0 0 10px;
}

.sf-topic {
  border: 1px solid #b7d8ca;
  background: var(--sf-accent-soft);
  color: var(--sf-accent-deep);
  border-radius: 999px;
  padding: 1px 8px;
  font-size: 7pt;
  font-weight: 700;
}

.sf-columns {
  column-count: 2;
  column-gap: 6mm;
  column-rule: 1px solid var(--sf-line);
  column-fill: balance;
}

.sf-page.landscape .sf-columns {
  column-count: 3;
  column-gap: 5mm;
}

.sf-page.sf-single .sf-columns {
  column-count: 1;
  column-rule: none;
}

.sf-section {
  break-inside: avoid-column;
  page-break-inside: avoid;
  margin: 0 0 9px;
  padding: 0 0 7px;
  border-bottom: 1px dashed #d7e6de;
}

.sf-section:last-child { border-bottom: 0; }

.sf-section-title {
  margin: 0 0 6px;
  padding: 3px 0 3px 7px;
  border-left: 3px solid var(--sf-accent);
  background: linear-gradient(90deg, var(--sf-accent-soft), transparent 85%);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 10.5pt;
  font-weight: 700;
  color: var(--sf-accent-deep);
  break-after: avoid;
}

.sf-h2 {
  margin: 7px 0 4px;
  font-size: 9.5pt;
  font-weight: 700;
  color: var(--sf-ink);
  break-after: avoid;
}

.sf-h3 {
  margin: 6px 0 3px;
  font-size: 9pt;
  font-weight: 700;
  color: var(--sf-muted);
  break-after: avoid;
}

.sf-p { margin: 0 0 5px; }

.sf-formula {
  margin: 4px 0 6px;
  padding: 5px 7px;
  background: var(--sf-formula-bg);
  border: 1px solid #cfe8dc;
  border-left: 3px solid var(--sf-accent);
  border-radius: 5px;
  overflow-x: auto;
  break-inside: avoid;
  text-align: center;
}

.sf-formula-inner { overflow-x: auto; }

.sf-caption {
  margin: 3px 0 0;
  font-size: 7pt;
  color: var(--sf-muted);
  text-align: center;
}

.sf-box {
  margin: 4px 0 6px;
  border-radius: 6px;
  border: 1px solid var(--sf-line);
  break-inside: avoid;
  overflow: hidden;
  background: #fff;
}

.sf-box-label {
  padding: 3px 8px;
  font-size: 7pt;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.sf-box-body { padding: 5px 8px 7px; font-size: 9pt; }

.sf-definition { border-color: #b7cfe8; }
.sf-definition .sf-box-label { background: #e8f2fc; color: #1a4f7a; }

.sf-theorem { border-color: #d3bcec; }
.sf-theorem .sf-box-label { background: #f3e9fb; color: #5a2d86; }

.sf-note { border-color: #e8d3a2; }
.sf-note .sf-box-label { background: #fff6e4; color: #8a5a10; }

.sf-example { border-color: #b7d8ca; }
.sf-example .sf-box-label { background: var(--sf-accent-soft); color: var(--sf-accent-deep); }

.sf-list { margin: 2px 0 6px 1rem; padding: 0; }
.sf-list li { margin-bottom: 2px; }

.sf-table-wrap { margin: 4px 0 7px; break-inside: avoid; }
.sf-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 7.8pt;
}
.sf-table th, .sf-table td {
  border: 1px solid var(--sf-line);
  padding: 3px 5px;
  text-align: left;
  vertical-align: top;
}
.sf-table th {
  background: var(--sf-accent-soft);
  color: var(--sf-accent-deep);
  font-weight: 800;
}
.sf-sym { font-weight: 700; white-space: nowrap; }

.katex { font-size: 1.02em; }
.katex-display { margin: 0.2em 0; }

.sf-footer {
  margin-top: 10px;
  padding-top: 6px;
  border-top: 1.5px solid var(--sf-accent);
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 7pt;
  color: var(--sf-muted);
}

.sf-footer strong { color: var(--sf-gold); }

@media print {
  @page {
    size: A4;
    margin: 10mm;
  }
  html, body {
    background: white !important;
    width: auto !important;
    height: auto !important;
  }
  .sf-page {
    width: auto !important;
    min-height: auto !important;
    padding: 0 !important;
    margin: 0 !important;
    box-shadow: none !important;
  }
  .sf-columns {
    column-fill: auto;
  }
  .sf-section, .sf-box, .sf-formula, .sf-table-wrap {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;

export function renderSchemaDocumentHtml(doc: SchemaDocument): string {
  const landscape = doc.pageFormat === "a4-landscape";
  const date = new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(doc.generatedAt));

  const topics = doc.topics
    .slice(0, 12)
    .map((t) => `<span class="sf-topic">${escapeHtml(t)}</span>`)
    .join("");

  const sections = doc.sections
    .map((sec, i) => {
      const blocks = sec.blocks.map(renderBlock).join("\n");
      return `<section class="sf-section"><h2 class="sf-section-title">${i + 1}. ${renderMixedMath(sec.title)}</h2>${blocks}</section>`;
    })
    .join("\n");

  // Columns for formulari and compact/balanced docs; single column only for detailed riassunti.
  const useColumns =
    doc.docType === "formulario" ||
    doc.docType === "completo" ||
    doc.depth !== "dettagliato";

  const pageClass = [
    "sf-page",
    landscape ? "landscape" : "",
    useColumns ? "" : "sf-single",
  ]
    .filter(Boolean)
    .join(" ");

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.title)}</title>
  <style>${getKatexCss()}</style>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <article class="${pageClass}">
    <header class="sf-header">
      <div>
        <div class="sf-brand">ClaudioTutoring · Schemi e Formulari</div>
        <h1 class="sf-title">${escapeHtml(doc.title)}</h1>
        <p class="sf-subtitle">${escapeHtml(doc.subject)} · ${DOC_TYPE_LABELS[doc.docType]} · ${DEPTH_LABELS[doc.depth]}</p>
      </div>
      <div class="sf-meta">
        <div>${escapeHtml(date)}</div>
        <div>${landscape ? "A4 orizzontale" : "A4 verticale"}</div>
      </div>
    </header>
    ${topics ? `<div class="sf-topics">${topics}</div>` : ""}
    <div class="sf-columns">
      ${sections}
    </div>
    <footer class="sf-footer">
      <div>Documento didattico · <strong>claudiotutoring.com</strong></div>
      <div>Verifica le formule sul materiale ufficiale del corso</div>
    </footer>
  </article>
</body>
</html>`;
}

export function estimatePageCount(doc: SchemaDocument): number {
  if (doc.pageEstimate) return doc.pageEstimate;
  const blocks = doc.sections.reduce((n, s) => n + s.blocks.length, 0);
  const perPage = doc.depth === "compatto" ? 18 : doc.depth === "dettagliato" ? 10 : 14;
  return Math.max(1, Math.ceil(blocks / perPage));
}
