import "server-only";

import katex from "katex";
import type { SchemaBlock, SchemaDocument } from "./types";
import { DEPTH_LABELS, DOC_TYPE_LABELS } from "./types";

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
  return `<div class="sf-formula">${html}${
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
@import url('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css');

:root {
  --sf-ink: #14241e;
  --sf-muted: #3d5a4e;
  --sf-line: #c5d5cc;
  --sf-accent: #087f5b;
  --sf-accent-soft: #e6f4ef;
  --sf-gold: #9a7b3c;
  --sf-paper: #fcfdfc;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: white;
  color: var(--sf-ink);
  font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  font-size: 10.5pt;
  line-height: 1.45;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.sf-page {
  width: 100%;
  max-width: 210mm;
  margin: 0 auto;
  padding: 14mm 14mm 16mm;
  background: var(--sf-paper);
}

.sf-page.landscape {
  max-width: 297mm;
  padding: 12mm 14mm;
}

.sf-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  border-bottom: 2.5px solid var(--sf-accent);
  padding-bottom: 10px;
  margin-bottom: 14px;
}

.sf-brand {
  font-size: 9pt;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--sf-accent);
}

.sf-meta {
  text-align: right;
  font-size: 8.5pt;
  color: var(--sf-muted);
}

.sf-title {
  margin: 0 0 4px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 18pt;
  font-weight: 700;
  color: var(--sf-ink);
  line-height: 1.2;
}

.sf-subtitle {
  margin: 0;
  font-size: 10pt;
  color: var(--sf-muted);
}

.sf-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 10px 0 16px;
}

.sf-topic {
  border: 1px solid var(--sf-line);
  background: var(--sf-accent-soft);
  color: var(--sf-accent);
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 8pt;
  font-weight: 600;
}

.sf-columns {
  column-count: 2;
  column-gap: 7mm;
  column-rule: 1px solid var(--sf-line);
}

.sf-page.landscape .sf-columns {
  column-count: 3;
}

.sf-section {
  break-inside: avoid;
  margin-bottom: 12px;
}

.sf-section-title {
  margin: 0 0 8px;
  padding: 4px 0 4px 8px;
  border-left: 3px solid var(--sf-accent);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 12pt;
  color: var(--sf-accent);
  break-after: avoid;
}

.sf-h2 {
  margin: 10px 0 6px;
  font-size: 11pt;
  color: var(--sf-ink);
  break-after: avoid;
}

.sf-h3 {
  margin: 8px 0 4px;
  font-size: 10pt;
  color: var(--sf-muted);
  break-after: avoid;
}

.sf-p { margin: 0 0 6px; }

.sf-formula {
  margin: 6px 0 8px;
  padding: 6px 8px;
  background: #f3faf7;
  border: 1px solid #d7ebe3;
  border-radius: 6px;
  overflow-x: auto;
  break-inside: avoid;
  text-align: center;
}

.sf-caption {
  margin: 4px 0 0;
  font-size: 8pt;
  color: var(--sf-muted);
  text-align: center;
}

.sf-box {
  margin: 6px 0 8px;
  border-radius: 6px;
  border: 1px solid var(--sf-line);
  break-inside: avoid;
  overflow: hidden;
}

.sf-box-label {
  padding: 3px 8px;
  font-size: 8pt;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.sf-box-body { padding: 6px 8px 8px; }

.sf-definition .sf-box-label { background: #e8f3ff; color: #1e4b7a; }
.sf-theorem .sf-box-label { background: #f3e8ff; color: #5b2d8e; }
.sf-note .sf-box-label { background: #fff6e0; color: #8a5a10; }
.sf-example .sf-box-label { background: var(--sf-accent-soft); color: var(--sf-accent); }

.sf-list { margin: 4px 0 8px 1.1rem; padding: 0; }
.sf-list li { margin-bottom: 3px; }

.sf-table-wrap { margin: 6px 0 10px; break-inside: avoid; }
.sf-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.5pt;
}
.sf-table th, .sf-table td {
  border: 1px solid var(--sf-line);
  padding: 4px 6px;
  text-align: left;
  vertical-align: top;
}
.sf-table th {
  background: var(--sf-accent-soft);
  color: var(--sf-accent);
  font-weight: 700;
}
.sf-sym { font-weight: 600; white-space: nowrap; }

.sf-footer {
  margin-top: 18px;
  padding-top: 8px;
  border-top: 1px solid var(--sf-line);
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 8pt;
  color: var(--sf-muted);
}

.sf-footer strong { color: var(--sf-gold); }

@media print {
  body { background: white; }
  .sf-page { max-width: none; padding: 0; }
  .sf-columns { column-fill: auto; }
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

  const dense = doc.depth === "compatto" || doc.docType === "formulario";

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.title)}</title>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <article class="sf-page${landscape ? " landscape" : ""}">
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
    <div class="${dense ? "sf-columns" : ""}">
      ${sections}
    </div>
    <footer class="sf-footer">
      <div>Documento generato per uso didattico · <strong>claudiotutoring.com</strong></div>
      <div>Verifica sempre le formule sul materiale ufficiale del corso</div>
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
