import "server-only";

import { readFileSync } from "fs";
import path from "path";
import katex from "katex";
import { repairLatex } from "./latex";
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

function renderKatex(latex: string, displayMode: boolean): string {
  const fixed = repairLatex(latex);
  try {
    return katex.renderToString(fixed, {
      displayMode,
      throwOnError: true,
      strict: "ignore",
    });
  } catch {
    try {
      return katex.renderToString(fixed, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
      });
    } catch {
      return `<code class="sf-latex-fallback">${escapeHtml(fixed)}</code>`;
    }
  }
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
    if (m[1] != null) parts.push(renderKatex(m[1].trim(), true));
    else if (m[2] != null) parts.push(renderKatex(m[2].trim(), false));
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(escapeHtml(text.slice(last)));
  return parts.join("");
}

function renderFormula(block: {
  latex: string;
  title?: string;
  caption?: string;
  conditions?: string;
  renderWarning?: boolean;
}): string {
  const html = renderKatex(block.latex, true);
  const title = block.title
    ? `<div class="sf-formula-title">${escapeHtml(block.title)}</div>`
    : "";
  const conditions = block.conditions
    ? `<p class="sf-formula-cond">${renderMixedMath(block.conditions)}</p>`
    : "";
  const caption = block.caption
    ? `<p class="sf-caption">${renderMixedMath(block.caption)}</p>`
    : "";
  const warn = block.renderWarning
    ? `<p class="sf-formula-warn">Verifica sul materiale</p>`
    : "";

  return `<div class="sf-formula">${title}<div class="sf-formula-inner">${html}</div>${conditions}${caption}${warn}</div>`;
}

function renderBlock(block: SchemaBlock): string {
  switch (block.kind) {
    case "heading":
      return `<h${block.level} class="sf-h${block.level}">${renderMixedMath(block.text)}</h${block.level}>`;
    case "paragraph":
      return `<p class="sf-p">${renderMixedMath(block.text)}</p>`;
    case "formula":
      return renderFormula(block);
    case "definition":
      return `<div class="sf-box sf-definition"><div class="sf-box-label">${escapeHtml(block.title)}</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "theorem":
      return `<div class="sf-box sf-theorem"><div class="sf-box-label">${escapeHtml(block.title)}</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "note":
      return `<div class="sf-box sf-note"><div class="sf-box-label">Nota</div><div class="sf-box-body">${renderMixedMath(block.body)}</div></div>`;
    case "example":
      return ""; // cheat sheet: skip examples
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
      return `<div class="sf-table-wrap"><table class="sf-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    }
    case "constants": {
      const hasValue = block.items.some((it) => Boolean(it.value));
      const rows = block.items
        .map((it) => {
          const cols = [
            `<td class="sf-sym">${renderMixedMath(it.symbol)}</td>`,
            `<td>${renderMixedMath(it.meaning)}</td>`,
          ];
          if (hasValue) cols.push(`<td>${escapeHtml(it.value || "—")}</td>`);
          cols.push(`<td>${escapeHtml(it.unit || "—")}</td>`);
          return `<tr>${cols.join("")}</tr>`;
        })
        .join("");
      const head = hasValue
        ? `<th>Simbolo</th><th>Grandezza</th><th>Valore</th><th>Unità</th>`
        : `<th>Simbolo</th><th>Grandezza</th><th>Unità</th>`;
      return `<div class="sf-table-wrap"><table class="sf-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    default:
      return "";
  }
}

/** Compact examination cheat-sheet styles (max ~2 A4 pages). */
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
  font-size: 8.4pt;
  line-height: 1.28;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.sf-page {
  width: 210mm;
  margin: 0 auto;
  padding: 7mm 8mm 8mm;
  background: var(--sf-paper);
}

.sf-page.landscape {
  width: 297mm;
  padding: 7mm 9mm;
}

.sf-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 8px;
  border-bottom: 2px solid var(--sf-accent);
  padding-bottom: 4px;
  margin-bottom: 5px;
}

.sf-brand {
  font-size: 6.5pt;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--sf-accent);
}

.sf-meta {
  text-align: right;
  font-size: 6.5pt;
  color: var(--sf-muted);
  line-height: 1.3;
}

.sf-title {
  margin: 1px 0 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 12pt;
  font-weight: 700;
  color: var(--sf-ink);
  line-height: 1.15;
}

.sf-subtitle {
  margin: 1px 0 0;
  font-size: 7pt;
  color: var(--sf-muted);
}

.sf-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 0 0 5px;
}

.sf-topic {
  border: 1px solid #b7d8ca;
  background: var(--sf-accent-soft);
  color: var(--sf-accent-deep);
  border-radius: 999px;
  padding: 0 6px;
  font-size: 6pt;
  font-weight: 700;
}

.sf-columns {
  column-count: 2;
  column-gap: 4.5mm;
  column-rule: 1px solid var(--sf-line);
  column-fill: auto;
}

.sf-page.landscape .sf-columns { column-count: 3; column-gap: 4mm; }
.sf-page.sf-single .sf-columns { column-count: 1; column-rule: none; }

.sf-section {
  margin: 0 0 4px;
  padding: 0 0 3px;
  border-bottom: 1px dashed #d7e6de;
  break-inside: auto;
}

.sf-section:last-child { border-bottom: 0; }

.sf-section-title {
  margin: 0 0 3px;
  padding: 1px 0 1px 5px;
  border-left: 2.5px solid var(--sf-accent);
  background: linear-gradient(90deg, var(--sf-accent-soft), transparent 80%);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 8.5pt;
  font-weight: 700;
  color: var(--sf-accent-deep);
  break-after: avoid;
}

.sf-h2, .sf-h3 {
  margin: 3px 0 2px;
  font-size: 8pt;
  font-weight: 700;
  color: var(--sf-ink);
  break-after: avoid;
}
.sf-h3 { color: var(--sf-muted); font-size: 7.5pt; }

.sf-p { margin: 0 0 3px; }

.sf-formula {
  margin: 2px 0 3px;
  padding: 3px 5px;
  background: var(--sf-formula-bg);
  border: 1px solid #cfe8dc;
  border-left: 2.5px solid var(--sf-accent);
  border-radius: 3px;
  overflow-x: auto;
  break-inside: avoid;
  page-break-inside: avoid;
  text-align: center;
}

.sf-formula-title {
  margin: 0 0 1px;
  font-size: 6.5pt;
  font-weight: 800;
  color: var(--sf-accent-deep);
  text-align: left;
}

.sf-formula-inner { overflow-x: auto; }
.sf-formula-cond {
  margin: 1px 0 0;
  font-size: 6.2pt;
  color: var(--sf-muted);
  text-align: left;
  font-style: italic;
}
.sf-formula-warn {
  margin: 1px 0 0;
  font-size: 6pt;
  color: #9a3412;
  text-align: left;
}
.sf-latex-fallback {
  font-size: 7pt;
  color: #9a3412;
  word-break: break-word;
}
.sf-caption {
  margin: 1px 0 0;
  font-size: 6.2pt;
  color: var(--sf-muted);
  text-align: center;
}

.sf-box {
  margin: 2px 0 3px;
  border-radius: 3px;
  border: 1px solid var(--sf-line);
  break-inside: avoid;
  page-break-inside: avoid;
  overflow: hidden;
  background: #fff;
}
.sf-box-label {
  padding: 1px 5px;
  font-size: 6pt;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.sf-box-body { padding: 3px 5px 4px; font-size: 7.5pt; }

.sf-definition { border-color: #b7cfe8; }
.sf-definition .sf-box-label { background: #e8f2fc; color: #1a4f7a; }
.sf-theorem { border-color: #d3bcec; }
.sf-theorem .sf-box-label { background: #f3e9fb; color: #5a2d86; }
.sf-note { border-color: #e8d3a2; }
.sf-note .sf-box-label { background: #fff6e4; color: #8a5a10; }

.sf-list { margin: 1px 0 3px 0.85rem; padding: 0; }
.sf-list li { margin-bottom: 1px; }

.sf-table-wrap { margin: 2px 0 3px; break-inside: avoid; }
.sf-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 6.8pt;
}
.sf-table th, .sf-table td {
  border: 1px solid var(--sf-line);
  padding: 1px 3px;
  text-align: left;
  vertical-align: top;
}
.sf-table th {
  background: var(--sf-accent-soft);
  color: var(--sf-accent-deep);
  font-weight: 800;
}
.sf-sym { font-weight: 700; white-space: nowrap; }

.katex { font-size: 0.95em; }
.katex-display { margin: 0.08em 0; }

.sf-footer {
  margin-top: 5px;
  padding-top: 3px;
  border-top: 1px solid var(--sf-accent);
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 6pt;
  color: var(--sf-muted);
}
.sf-footer strong { color: var(--sf-gold); }

@media print {
  @page {
    size: A4;
    margin: 8mm 7mm 10mm;
  }
  html, body {
    background: white !important;
    width: auto !important;
    height: auto !important;
  }
  .sf-page {
    width: auto !important;
    min-height: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
  }
  .sf-columns { column-fill: auto; }
  .sf-section-title, .sf-h2, .sf-h3 {
    break-after: avoid;
    page-break-after: avoid;
  }
  .sf-formula, .sf-box, .sf-table-wrap {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .sf-footer { display: none; }
}
`;

export function renderSchemaDocumentHtml(doc: SchemaDocument): string {
  const landscape = doc.pageFormat === "a4-landscape";
  const date = new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(doc.generatedAt));

  const topics = doc.topics
    .slice(0, 8)
    .map((t) => `<span class="sf-topic">${escapeHtml(t)}</span>`)
    .join("");

  const sections = doc.sections
    .map((sec, i) => {
      const blocks = sec.blocks.map(renderBlock).filter(Boolean).join("\n");
      return `<section class="sf-section"><h2 class="sf-section-title">${i + 1}. ${escapeHtml(sec.title)}</h2>${blocks}</section>`;
    })
    .join("\n");

  // Always two columns for cheat-sheet density (3 in landscape).
  const pageClass = ["sf-page", landscape ? "landscape" : ""]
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
        <div class="sf-brand">ClaudioTutoring · Formulario</div>
        <h1 class="sf-title">${escapeHtml(doc.title)}</h1>
        <p class="sf-subtitle">${escapeHtml(doc.subject)} · ${DOC_TYPE_LABELS[doc.docType]} · ${DEPTH_LABELS[doc.depth]}</p>
      </div>
      <div class="sf-meta">
        <div>${escapeHtml(date)}</div>
        <div>Max 2 pag. A4</div>
      </div>
    </header>
    ${topics ? `<div class="sf-topics">${topics}</div>` : ""}
    <div class="sf-columns">
      ${sections}
    </div>
    <footer class="sf-footer">
      <div><strong>claudiotutoring.com</strong></div>
      <div>Verifica le formule sul materiale del corso</div>
    </footer>
  </article>
</body>
</html>`;
}

export function estimatePageCount(doc: SchemaDocument): number {
  const blocks = doc.sections.reduce((n, s) => n + s.blocks.length, 0);
  const perPage = doc.depth === "compatto" ? 22 : doc.depth === "dettagliato" ? 16 : 18;
  const estimated = Math.max(1, Math.ceil(blocks / perPage));
  // Hard product rule: never claim more than 2 pages.
  return Math.min(2, doc.pageEstimate ? Math.min(2, doc.pageEstimate) : estimated);
}
