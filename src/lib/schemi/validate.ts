import { repairLatex, repairMixedMathText, sanitizeLatex } from "./latex";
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

/**
 * If the model dumped raw LaTeX commands without $...$, wrap command runs
 * so KaTeX can render them in definitions/notes/conditions.
 */
function ensureMathDelimiters(text: string): string {
  if (!text || text.includes("$")) return text;
  if (!/\\[a-zA-Z]+/.test(text)) return text;
  return text.replace(
    /\\[a-zA-Z]+(?:\s*\{[^{}]*\})*(?:\s*_\{[^{}]*\}|\s*\^[{\w}]|\s*_[{\w}])*/g,
    (m) => `$${m}$`,
  );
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

  s = s.replace(/,\s*"[^"]*$/g, "");
  s = s.replace(/,\s*$/g, "");
  s = s.replace(/,\s*([}\]])/g, "$1");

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
  s = s.replace(/,\s*([}\]])/g, "$1");
  return s;
}

function tryParseJson(text: string): unknown {
  return JSON.parse(text);
}

/**
 * Pre-protect LaTeX-like backslash sequences inside JSON strings so that
 * under-escaped model output (e.g. "\nabla") does not get eaten by JSON.parse.
 * Only rewrites INVALID JSON escapes; leaves valid ones alone.
 */
export function protectLatexInJsonText(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (!inString) {
      out += ch;
      if (ch === '"') inString = true;
      continue;
    }
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      const next = raw[i + 1];
      // Valid JSON escapes
      if (
        next === '"' ||
        next === "\\" ||
        next === "/" ||
        next === "b" ||
        next === "f" ||
        next === "n" ||
        next === "r" ||
        next === "t" ||
        next === "u"
      ) {
        // Ambiguous: \n could be newline OR start of \nabla, \neq, \nu
        // Look ahead for LaTeX command tails after n/t/r/b/f
        if (next === "n" || next === "t" || next === "r" || next === "b" || next === "f") {
          const rest = raw.slice(i + 1, i + 12);
          const latexTail =
            /^(nabla|neq|nu(?![a-zA-Z])|times|theta|tau(?![a-zA-Z])|frac|rho(?![a-zA-Z])|beta|partial|infty|int|oint|cdot|cos|sin|tan|ln|log|lim|left|right|mathbf|mathrm|mathrm|text)/.test(
              rest,
            );
          if (latexTail) {
            out += "\\\\";
            escaped = false;
            continue;
          }
        }
        out += ch;
        escaped = true;
        continue;
      }
      // Invalid escape like \p \a \c → double it for LaTeX
      out += "\\\\";
      continue;
    }
    if (ch === '"') {
      inString = false;
      out += ch;
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Estrae e ripara JSON dalla risposta modello.
 * Gestisce markdown fences, virgole finali, escaping LaTeX e risposte troncate.
 */
export function extractJsonObject(raw: string): unknown {
  const body = stripBomAndFences(raw);
  const protectedBody = protectLatexInJsonText(body);
  const candidates = [
    protectedBody,
    repairJsonText(protectedBody),
    body,
    repairJsonText(body),
  ];

  const repaired = repairJsonText(protectedBody);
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
  if (t.includes("comp") || t.includes("essen")) return "compatto";
  if (t.includes("dett") || t.includes("compl")) return "dettagliato";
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
    const text = repairMixedMathText(asString(o.text || o.title));
    if (!text) return null;
    return { kind: "heading", level, text };
  }
  if (kind === "paragraph" || kind === "p" || kind === "text") {
    const text = repairMixedMathText(asString(o.text || o.body));
    if (!text) return null;
    return { kind: "paragraph", text };
  }
  if (kind === "formula" || kind === "math" || kind === "equation") {
    const rawLatex = asString(o.latex || o.tex || o.formula || o.text);
    if (!rawLatex) return null;
    const { latex, ok } = sanitizeLatex(rawLatex);
    if (!latex) return null;
    return {
      kind: "formula",
      latex,
      title: asString(o.title || o.name) || undefined,
      caption: asString(o.caption) || undefined,
      conditions:
        ensureMathDelimiters(
          asString(o.conditions || o.validity || o.ipotesi),
        ) || undefined,
      sourcePages: asString(o.sourcePages || o.pages || o.pageRef) || undefined,
      renderWarning: ok ? undefined : true,
    };
  }
  if (kind === "definition" || kind === "definizione") {
    const title = asString(o.title) || "Definizione";
    const body = ensureMathDelimiters(repairMixedMathText(asString(o.body || o.text)));
    if (!body) return null;
    return { kind: "definition", title, body };
  }
  if (kind === "theorem" || kind === "teorema") {
    const title = asString(o.title) || "Teorema";
    const body = ensureMathDelimiters(repairMixedMathText(asString(o.body || o.text)));
    if (!body) return null;
    return { kind: "theorem", title, body };
  }
  if (kind === "note" || kind === "nota" || kind === "warning" || kind === "osservazione") {
    const body = ensureMathDelimiters(repairMixedMathText(asString(o.body || o.text)));
    if (!body) return null;
    return { kind: "note", body };
  }
  if (kind === "example" || kind === "esempio") {
    const body = repairMixedMathText(asString(o.body || o.text));
    if (!body) return null;
    return {
      kind: "example",
      title: asString(o.title) || undefined,
      body,
    };
  }
  if (kind === "list" || kind === "lista" || kind === "bullets") {
    const items = asStringArray(o.items).map(repairMixedMathText);
    if (items.length === 0) return null;
    return { kind: "list", ordered: Boolean(o.ordered), items };
  }
  if (kind === "table" || kind === "tabella") {
    const headers = asStringArray(o.headers).map(repairMixedMathText);
    const rowsRaw = Array.isArray(o.rows) ? o.rows : [];
    const rows = rowsRaw
      .map((r) =>
        Array.isArray(r) ? r.map((c) => repairMixedMathText(asString(c))) : [],
      )
      .filter((r) => r.length > 0);
    if (headers.length === 0 || rows.length === 0) return null;
    return {
      kind: "table",
      caption: asString(o.caption) || undefined,
      headers,
      rows,
    };
  }
  if (kind === "constants" || kind === "costanti" || kind === "units" || kind === "symbols") {
    const itemsRaw = Array.isArray(o.items) ? o.items : [];
    const items: {
      symbol: string;
      meaning: string;
      value?: string;
      unit?: string;
    }[] = [];
    for (const it of itemsRaw) {
      if (!it || typeof it !== "object") continue;
      const row = it as Record<string, unknown>;
      let symbol = asString(row.symbol || row.name);
      if (symbol && !symbol.includes("$")) {
        const repaired = repairLatex(symbol);
        if (repaired && /\\|[α-ωΑ-Ω∇∂]/.test(repaired)) {
          symbol = `$${repaired}$`;
        }
      } else {
        symbol = repairMixedMathText(symbol);
      }
      const meaning = repairMixedMathText(
        asString(row.meaning || row.description || row.body),
      );
      if (!symbol || !meaning) continue;
      const value = asString(row.value);
      const unit = asString(row.unit);
      items.push({
        symbol,
        meaning,
        ...(value ? { value } : {}),
        ...(unit ? { unit } : {}),
      });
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
    sourcePages: asString(o.sourcePages || o.pages) || undefined,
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
    outlineTopics: asStringArray(o.outlineTopics),
    generationNotes: asStringArray(o.generationNotes).length
      ? asStringArray(o.generationNotes)
      : undefined,
  };
}

export function parseSectionPayload(raw: unknown): SchemaSection {
  if (!raw || typeof raw !== "object") {
    throw new Error("Sezione AI non valida.");
  }
  const o = raw as Record<string, unknown>;
  // Accept either { section: {...} } or a bare section / { blocks, title }
  const sectionRaw = o.section && typeof o.section === "object" ? o.section : o;
  const section = normalizeSection(sectionRaw, 0);
  if (!section) throw new Error("Sezione senza blocchi validi.");
  return section;
}

export function parseOutlinePayload(raw: unknown): {
  subject: string;
  chapters: { id: string; title: string; pageFrom?: number; pageTo?: number; focus: string }[];
} {
  if (!raw || typeof raw !== "object") {
    throw new Error("Outline non valido.");
  }
  const o = raw as Record<string, unknown>;
  const subject = asString(o.subject) || "Materia";
  const chaptersRaw = Array.isArray(o.chapters)
    ? o.chapters
    : Array.isArray(o.topics)
      ? o.topics
      : [];
  const chapters: {
    id: string;
    title: string;
    pageFrom?: number;
    pageTo?: number;
    focus: string;
  }[] = [];

  for (let i = 0; i < chaptersRaw.length; i++) {
    const c = chaptersRaw[i];
    if (typeof c === "string") {
      const title = c.trim();
      if (!title) continue;
      chapters.push({
        id: uid("ch"),
        title,
        focus: title,
      });
      continue;
    }
    if (!c || typeof c !== "object") continue;
    const row = c as Record<string, unknown>;
    const title = asString(row.title || row.name || row.topic);
    if (!title) continue;
    const pageFrom =
      typeof row.pageFrom === "number"
        ? row.pageFrom
        : typeof row.from === "number"
          ? row.from
          : undefined;
    const pageTo =
      typeof row.pageTo === "number"
        ? row.pageTo
        : typeof row.to === "number"
          ? row.to
          : undefined;
    chapters.push({
      id: asString(row.id) || uid("ch"),
      title,
      pageFrom,
      pageTo,
      focus: asString(row.focus || row.summary) || title,
    });
  }

  if (chapters.length === 0) {
    throw new Error("Nessun capitolo/argomento individuato nel materiale.");
  }

  return { subject, chapters };
}
