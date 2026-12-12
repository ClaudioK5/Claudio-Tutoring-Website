import type {
  SchemaBlock,
  SchemaDepth,
  SchemaDocType,
  SchemaDocument,
  SchemaPageFormat,
  SchemaSection,
} from "./types";

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v.trim() : fallback;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => asString(x)).filter(Boolean);
}

function stripBomAndFences(raw: string): string {
  let s = raw.trim().replace(/^\uFEFF/, "");
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) s = fenced[1].trim();
  const start = s.indexOf("{");
  if (start > 0) s = s.slice(start);
  return s.trim();
}

/** Fix common model JSON issues: trailing commas, light truncation. */
function repairJsonText(input: string): string {
  let s = input.trim();

  // Drop truncated trailing string fragment after last complete structure hint
  s = s.replace(/,\s*"[^"]*$/g, "");
  s = s.replace(/,\s*$/g, "");

  // Remove trailing commas before } or ]
  s = s.replace(/,\s*([}\]])/g, "$1");

  // Balance braces/brackets if response was cut off
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    if (ch === "}" || ch === "]") {
      if (stack.length && stack[stack.length - 1] === ch) stack.pop();
    }
  }
  if (inString) s += '"';
  s = s.replace(/,\s*$/g, "");
  while (stack.length) s += stack.pop();

  // One more trailing-comma pass after closing
  s = s.replace(/,\s*([}\]])/g, "$1");
  return s;
}

function tryParseJson(text: string): unknown {
  return JSON.parse(text);
}

/**
 * Estrae e ripara JSON dalla risposta modello.
 * Gestisce markdown fences, virgole finali e risposte troncate.
 */
export function extractJsonObject(raw: string): unknown {
  const body = stripBomAndFences(raw);
  const candidates = [body, repairJsonText(body)];

  // Also try cutting at last complete-looking closing brace after repair
  const repaired = repairJsonText(body);
  const lastBrace = repaired.lastIndexOf("}");
  if (lastBrace > 0) {
    candidates.push(repairJsonText(repaired.slice(0, lastBrace + 1)));
  }

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      return tryParseJson(candidate);
    } catch (err) {
      lastError = err;
    }
  }

  const detail =
    lastError instanceof Error ? lastError.message : "JSON non valido";
  throw new Error(
    `Impossibile leggere il JSON generato dal modello (${detail}). Riprova.`,
  );
}

function normalizeDocType(raw: unknown): SchemaDocType {
  const t = asString(raw).toLowerCase();
  if (t.includes("form")) return "formulario";
  if (t.includes("riass")) return "riassunto";
  if (t.includes("compl")) return "completo";
  if (t.includes("schem") || t.includes("teor")) return "schema";
  return "formulario";
}

function normalizeDepth(raw: unknown): SchemaDepth {
  const t = asString(raw).toLowerCase();
  if (t.includes("comp")) return "compatto";
  if (t.includes("dett")) return "dettagliato";
  return "equilibrato";
}

function normalizeFormat(raw: unknown): SchemaPageFormat {
  const t = asString(raw).toLowerCase();
  if (t.includes("land") || t.includes("orizz")) return "a4-landscape";
  return "a4-portrait";
}

function normalizeBlock(raw: unknown): SchemaBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const kind = asString(o.kind || o.type).toLowerCase();

  if (kind === "heading" || kind === "h2" || kind === "h3") {
    const level = Number(o.level) === 3 ? 3 : 2;
    const text = asString(o.text || o.title);
    if (!text) return null;
    return { kind: "heading", level, text };
  }
  if (kind === "paragraph" || kind === "p" || kind === "text") {
    const text = asString(o.text || o.body);
    if (!text) return null;
    return { kind: "paragraph", text };
  }
  if (kind === "formula" || kind === "math" || kind === "equation") {
    const latex = asString(o.latex || o.tex || o.formula || o.text);
    if (!latex) return null;
    return {
      kind: "formula",
      latex: latex.replace(/^\$+|\$+$/g, "").trim(),
      caption: asString(o.caption) || undefined,
    };
  }
  if (kind === "definition" || kind === "definizione") {
    const title = asString(o.title) || "Definizione";
    const body = asString(o.body || o.text);
    if (!body) return null;
    return { kind: "definition", title, body };
  }
  if (kind === "theorem" || kind === "teorema") {
    const title = asString(o.title) || "Teorema";
    const body = asString(o.body || o.text);
    if (!body) return null;
    return { kind: "theorem", title, body };
  }
  if (kind === "note" || kind === "nota" || kind === "warning") {
    const body = asString(o.body || o.text);
    if (!body) return null;
    return { kind: "note", body };
  }
  if (kind === "example" || kind === "esempio") {
    const body = asString(o.body || o.text);
    if (!body) return null;
    return {
      kind: "example",
      title: asString(o.title) || undefined,
      body,
    };
  }
  if (kind === "list" || kind === "lista" || kind === "bullets") {
    const items = asStringArray(o.items);
    if (items.length === 0) return null;
    return { kind: "list", ordered: Boolean(o.ordered), items };
  }
  if (kind === "table" || kind === "tabella") {
    const headers = asStringArray(o.headers);
    const rowsRaw = Array.isArray(o.rows) ? o.rows : [];
    const rows = rowsRaw
      .map((r) => (Array.isArray(r) ? r.map((c) => asString(c)) : []))
      .filter((r) => r.length > 0);
    if (headers.length === 0 || rows.length === 0) return null;
    return {
      kind: "table",
      caption: asString(o.caption) || undefined,
      headers,
      rows,
    };
  }
  if (kind === "constants" || kind === "costanti" || kind === "units") {
    const itemsRaw = Array.isArray(o.items) ? o.items : [];
    const items: { symbol: string; meaning: string; unit?: string }[] = [];
    for (const it of itemsRaw) {
      if (!it || typeof it !== "object") continue;
      const row = it as Record<string, unknown>;
      const symbol = asString(row.symbol || row.name);
      const meaning = asString(row.meaning || row.description || row.body);
      if (!symbol || !meaning) continue;
      const unit = asString(row.unit);
      items.push(unit ? { symbol, meaning, unit } : { symbol, meaning });
    }
    if (items.length === 0) return null;
    return { kind: "constants", items };
  }
  return null;
}

function normalizeSection(raw: unknown, index: number): SchemaSection | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const title = asString(o.title) || `Sezione ${index + 1}`;
  const blocksRaw = Array.isArray(o.blocks) ? o.blocks : [];
  const blocks = blocksRaw
    .map(normalizeBlock)
    .filter((b): b is SchemaBlock => Boolean(b));
  if (blocks.length === 0) return null;
  return {
    id: asString(o.id) || uid("sec"),
    title,
    blocks,
  };
}

export function parseSchemaDocument(
  raw: unknown,
  defaults: {
    docType: SchemaDocType;
    depth: SchemaDepth;
    pageFormat: SchemaPageFormat;
    includeDiagrams: boolean;
    includeExamples: boolean;
    topics: string[];
    subject?: string;
  },
): SchemaDocument {
  if (!raw || typeof raw !== "object") {
    throw new Error("Documento AI non valido.");
  }
  const o = raw as Record<string, unknown>;
  const sectionsRaw = Array.isArray(o.sections) ? o.sections : [];
  const sections = sectionsRaw
    .map((s, i) => normalizeSection(s, i))
    .filter((s): s is SchemaSection => Boolean(s));

  if (sections.length === 0) {
    throw new Error("Nessuna sezione valida nel documento generato. Riprova.");
  }

  const topics = asStringArray(o.topics);
  const subject =
    asString(o.subject || o.subjectTitle) || defaults.subject || "Materia";

  return {
    id: uid("schema"),
    title:
      asString(o.title) ||
      `${defaults.docType === "formulario" ? "Formulario" : "Schema"} — ${subject}`,
    subject,
    docType: normalizeDocType(o.docType) || defaults.docType,
    depth: normalizeDepth(o.depth) || defaults.depth,
    pageFormat: normalizeFormat(o.pageFormat) || defaults.pageFormat,
    topics: topics.length > 0 ? topics : defaults.topics,
    includeDiagrams: defaults.includeDiagrams,
    includeExamples: defaults.includeExamples,
    sections,
    generatedAt: new Date().toISOString(),
    pageEstimate:
      typeof o.pageEstimate === "number" && Number.isFinite(o.pageEstimate)
        ? Math.max(1, Math.round(o.pageEstimate))
        : undefined,
  };
}
