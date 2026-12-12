import "server-only";

import { uploadToDeepSeek as uploadToDeepSeekBase } from "@/lib/ripasso/deepseek";
import type {
  SchemaConfig,
  SchemaDepth,
  SchemaDocument,
  SchemaOutline,
  SchemaOutlineChapter,
  SchemaSection,
} from "./types";
import {
  extractJsonObject,
  parseOutlinePayload,
  parseSchemaDocument,
  parseSectionPayload,
} from "./validate";
import { SCHEMI_MAX_FILE_BYTES } from "./limits";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

type ContentPart =
  | { type: "file"; file_id: string }
  | { type: "text"; text: string };

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "DEEPSEEK_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
    );
  }
  return key;
}

function summarizeApiError(detail: string): string {
  const trimmed = detail.trim().slice(0, 280);
  return trimmed || "Errore sconosciuto.";
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function classifyUpload(file: {
  name: string;
  type: string;
  size: number;
}): { purpose: "rich_layout_recognition" | "user_data"; kind: "document" | "image" | "text" } {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (file.size <= 0) throw new Error("File vuoto.");
  if (file.size > SCHEMI_MAX_FILE_BYTES) {
    throw new Error("File troppo grande (max 100 MB per file).");
  }
  const isPdf = type === "application/pdf" || name.endsWith(".pdf");
  const isDocx =
    name.endsWith(".docx") ||
    type.includes("wordprocessingml") ||
    type.includes("msword");
  const isImage =
    type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(name);

  if (isPdf) return { purpose: "rich_layout_recognition", kind: "document" };
  if (isDocx) return { purpose: "user_data", kind: "document" };
  if (isImage) return { purpose: "user_data", kind: "image" };
  throw new Error("Formato non supportato. Usa PDF, DOCX, PNG, JPG o WEBP.");
}

export async function uploadToDeepSeek(
  file: Blob,
  filename: string,
  purpose: "rich_layout_recognition" | "user_data",
) {
  return uploadToDeepSeekBase(file, filename, purpose);
}

function depthGuide(depth: SchemaDepth): string {
  if (depth === "compatto") {
    return `Modalità ESSENZIALE: solo formule fondamentali + costanti chiave + condizioni minime. Poche note. Copri COMUNQUE tutti i macro-argomenti.`;
  }
  if (depth === "dettagliato") {
    return `Modalità COMPLETA: formule fondamentali + derivate rilevanti + casi particolari da esercizi + definizioni + condizioni di validità + osservazioni + costanti/valori.`;
  }
  return `Modalità EQUILIBRATA (default): tutte le formule fondamentali del capitolo, casi particolari più usati negli esercizi, definizioni, condizioni di validità, brevi spiegazioni, costanti con valori se rilevanti.`;
}

function typeGuide(docType: string): string {
  const map: Record<string, string> = {
    formulario:
      "Formulario: priorità a formule, relazioni, costanti, unità, condizioni. Densità alta, testo minimo ma titoli chiari.",
    schema:
      "Schema teorico: definizioni, teoremi, concetti e relazioni logiche con formule di supporto.",
    riassunto:
      "Riassunto strutturato per argomenti, con formule essenziali incorporate.",
    completo:
      "Mix completo: formule + teoria essenziale + tabelle/costanti + note didattiche.",
  };
  return map[docType] || map.formulario!;
}

const LATEX_RULES = `LaTeX (CRITICO):
- Metti la matematica SOLO nel campo "latex" (senza $) oppure tra $...$ nel testo.
- Escape JSON CORRETTO: ogni backslash LaTeX deve essere doppio nel JSON grezzo (es. "\\\\nabla", "\\\\cdot", "\\\\frac{a}{b}", "\\\\oint", "\\\\partial").
- Usa comandi espliciti: \\\\nabla, \\\\nabla\\\\cdot, \\\\nabla\\\\times, \\\\partial, \\\\cdot, \\\\times, \\\\int, \\\\oint, \\\\sum, \\\\mathbf{E}, \\\\vec{v}.
- NON usare unicode (∇ · × ∂) al posto dei comandi.
- Ogni formula DEVE avere "title" descrittivo breve (es. "Capacità condensatore piano", non solo "Capacità").
- Aggiungi "conditions" quando rilevante (ipotesi, segno, regime).
- Aggiungi "sourcePages" se individuabili (es. "42-48").`;

async function callModel(input: {
  apiKey: string;
  system: string;
  contentParts: ContentPart[];
  temperature: number;
  maxTokens: number;
}): Promise<string> {
  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: input.temperature,
    max_tokens: input.maxTokens,
    messages: [
      { role: "system", content: input.system },
      { role: "user", content: input.contentParts },
    ],
    response_format: { type: "json_object" },
  };

  let res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (/response_format|json_object/i.test(detail)) {
      delete body.response_format;
      res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${input.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const detail2 = await res.text().catch(() => "");
        throw new Error(
          `Chiamata modello fallita (${res.status}). ${summarizeApiError(detail2 || detail)}`,
        );
      }
    } else {
      throw new Error(
        `Chiamata modello fallita (${res.status}). ${summarizeApiError(detail)}`,
      );
    }
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Risposta vuota dal modello.");
  }
  return content;
}

async function repairBrokenJsonWithModel(
  apiKey: string,
  broken: string,
): Promise<string> {
  return callModel({
    apiKey,
    system:
      "Riparatore JSON. Restituisci SOLO un oggetto JSON valido. Nei campi latex raddoppia sempre i backslash (\\\\nabla, \\\\frac).",
    contentParts: [
      {
        type: "text",
        text: `Ripara questo JSON troncato/invalido e restituisci l'oggetto completo valido:\n\n${broken.slice(0, 14000)}`,
      },
    ],
    temperature: 0,
    maxTokens: 8000,
  });
}

function fileParts(fileIds: string[]): ContentPart[] {
  return fileIds.map((file_id) => ({ type: "file" as const, file_id }));
}

/** Build topic outline / chapter map from material (or user topics). */
export async function buildSchemaOutline(input: {
  config: SchemaConfig;
  fileIds: string[];
  fileNames: string[];
}): Promise<SchemaOutline> {
  if (input.config.topics.length > 0) {
    return {
      subject: input.config.subject || "Materia",
      chapters: input.config.topics.map((t, i) => ({
        id: `ch_${i + 1}`,
        title: t,
        focus: t,
      })),
    };
  }

  if (input.fileIds.length === 0) {
    const subject = input.config.subject || "Materia universitaria";
    return {
      subject,
      chapters: [
        {
          id: "ch_1",
          title: subject,
          focus: `Argomenti fondamentali di ${subject}`,
        },
      ],
    };
  }

  const key = getApiKey();
  const prompt = `Sei un docente universitario. Analizza TUTTO il materiale (${input.fileNames.join(", ")}).

Costruisci la mappa gerarchica degli argomenti per un formulario/schema didattico.
Non fermarti alle prime pagine: usa indice, capitoli, sezioni e contenuto.

Restituisci SOLO JSON:
{
  "subject": "nome materia",
  "chapters": [
    {
      "id": "ch1",
      "title": "titolo capitolo/macro-argomento",
      "pageFrom": 1,
      "pageTo": 40,
      "focus": "cosa deve coprire questa sezione del formulario"
    }
  ]
}

Regole:
- 6-16 capitoli per corsi ampi; 3-8 per materiali brevi.
- Ogni capitolo deve essere semanticamente coerente.
- pageFrom/pageTo se individuabili, altrimenti ometti.
- Lingua italiana.
- Materia suggerita: ${input.config.subject || "rileva dal materiale"}.`;

  const content = await callModel({
    apiKey: key,
    system:
      "Analista di dispense universitarie. Solo JSON con subject e chapters. Copri l'intero materiale.",
    contentParts: [...fileParts(input.fileIds), { type: "text", text: prompt }],
    temperature: 0.2,
    maxTokens: 4000,
  });

  try {
    return parseOutlinePayload(extractJsonObject(content));
  } catch {
    const repaired = await repairBrokenJsonWithModel(key, content);
    return parseOutlinePayload(extractJsonObject(repaired));
  }
}

async function generateChapterSection(input: {
  apiKey: string;
  config: SchemaConfig;
  fileIds: string[];
  fileNames: string[];
  chapter: SchemaOutlineChapter;
  subject: string;
}): Promise<SchemaSection> {
  const pages =
    input.chapter.pageFrom != null && input.chapter.pageTo != null
      ? `Pagine indicative del materiale: ${input.chapter.pageFrom}-${input.chapter.pageTo}.`
      : "Individua le pagine pertinenti se possibile.";

  const examples = input.config.includeExamples
    ? "Includi al massimo 1 esempio brevissimo se chiarisce una formula."
    : "Niente esempi svolti.";

  const prompt = `Genera UNA sezione di formulario/schema universitario per ClaudioTutoring.

Materia: ${input.subject}
Capitolo da coprire: ${input.chapter.title}
Focus: ${input.chapter.focus}
${pages}
Materiale: ${input.fileNames.join(", ") || "conoscenza accademica consolidata STEM"}
Tipo documento: ${input.config.docType} — ${typeGuide(input.config.docType)}
${depthGuide(input.config.depth)}
${examples}

Comportati come docente esperto nella materia. Priorità assoluta al materiale caricato.
Mantieni la notazione del professore quando possibile.
Non inventare formule non supportate dal materiale presentandole come se fossero negli appunti.
Se integri qualcosa di standard del corso, mettilo in una note chiaramente come "integrazione didattica".

Per questo capitolo includi:
- Formule fondamentali con title descrittivo
- Casi particolari usati negli esercizi (piano/cilindrico/sferico, limiti, approssimazioni, ecc.)
- Definizioni matematiche essenziali
- Condizioni di validità / segni / convenzioni
- Costanti e unità se rilevanti (con value numerico se costante fisica)

${LATEX_RULES}

Restituisci SOLO JSON:
{
  "section": {
    "id": "${input.chapter.id}",
    "title": "${input.chapter.title.replace(/"/g, "'")}",
    "sourcePages": "",
    "blocks": [
      {
        "kind": "formula",
        "title": "titolo descrittivo",
        "latex": "\\\\mathbf{E}=-\\\\nabla V",
        "conditions": "campo elettrostatico",
        "sourcePages": "12-14"
      },
      { "kind": "definition", "title": "...", "body": "..." },
      { "kind": "note", "body": "..." },
      {
        "kind": "constants",
        "items": [
          { "symbol": "\\\\varepsilon_0", "meaning": "costante dielettrica del vuoto", "value": "8.854e-12", "unit": "C^2/(N m^2)" }
        ]
      }
    ]
  }
}

Kinds ammessi: formula, definition, theorem, note, paragraph, list, table, constants, example, heading.
Chiudi sempre tutto il JSON.`;

  const contentParts: ContentPart[] = [
    ...fileParts(input.fileIds),
    { type: "text", text: prompt },
  ];

  const run = async (extra?: string) => {
    const content = await callModel({
      apiKey: input.apiKey,
      system:
        "Docente universitario. Generi sezioni di formulario JSON di alta qualità. Solo JSON valido, LaTeX con backslash doppi.",
      contentParts: extra
        ? [...contentParts, { type: "text", text: extra }]
        : contentParts,
      temperature: 0.2,
      maxTokens: input.config.depth === "dettagliato" ? 7000 : 5500,
    });
    try {
      return parseSectionPayload(extractJsonObject(content));
    } catch {
      const repaired = await repairBrokenJsonWithModel(input.apiKey, content);
      return parseSectionPayload(extractJsonObject(repaired));
    }
  };

  try {
    const section = await run();
    return {
      ...section,
      id: input.chapter.id,
      title: section.title || input.chapter.title,
      sourcePages:
        section.sourcePages ||
        (input.chapter.pageFrom != null && input.chapter.pageTo != null
          ? `${input.chapter.pageFrom}-${input.chapter.pageTo}`
          : section.sourcePages),
    };
  } catch (err) {
    console.error("[schemi] chapter failed, retry", input.chapter.title, err);
    const section = await run(
      "RETRY: JSON più corto ma completo per QUESTO capitolo. Massimo 12 blocchi. Escape LaTeX impeccabile (\\\\\\\\nabla).",
    );
    return {
      ...section,
      id: input.chapter.id,
      title: section.title || input.chapter.title,
    };
  }
}

async function reviewMissingChapters(input: {
  apiKey: string;
  outline: SchemaOutline;
  sections: SchemaSection[];
}): Promise<string[]> {
  const present = input.sections.map((s) => s.title).join(" | ");
  const expected = input.outline.chapters
    .map((c) => `- ${c.id}: ${c.title}`)
    .join("\n");

  try {
    const content = await callModel({
      apiKey: input.apiKey,
      system:
        "Revisore didattico. Confronta copertura argomenti. Solo JSON. Non inventare correttezza matematica assoluta.",
      contentParts: [
        {
          type: "text",
          text: `Outline richiesto:\n${expected}\n\nSezioni generate:\n${present}\n\nRestituisci JSON:\n{"missingChapterIds":["ch1"],"notes":["..."]}\nElenca solo capitoli chiaramente assenti o vuoti. Se copertura ok: missingChapterIds [].`,
        },
      ],
      temperature: 0,
      maxTokens: 1500,
    });
    const parsed = extractJsonObject(content) as {
      missingChapterIds?: unknown;
      notes?: unknown;
    };
    const ids = Array.isArray(parsed.missingChapterIds)
      ? parsed.missingChapterIds.map((x) => String(x))
      : [];
    return ids;
  } catch {
    // Deterministic fallback: titles fuzzy match
    const missing: string[] = [];
    for (const ch of input.outline.chapters) {
      const hit = input.sections.some((s) => {
        const a = s.title.toLowerCase();
        const b = ch.title.toLowerCase();
        return a.includes(b.slice(0, 18)) || b.includes(a.slice(0, 18));
      });
      if (!hit) missing.push(ch.id);
    }
    return missing;
  }
}

function mergeConstants(sections: SchemaSection[]): SchemaSection[] {
  const items: {
    symbol: string;
    meaning: string;
    value?: string;
    unit?: string;
  }[] = [];
  const seen = new Set<string>();

  for (const sec of sections) {
    for (const b of sec.blocks) {
      if (b.kind !== "constants") continue;
      for (const it of b.items) {
        const key = `${it.symbol}|${it.meaning}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(it);
      }
    }
  }

  if (items.length < 3) return sections;

  // Remove per-section constants tables; add one global at end
  const cleaned: SchemaSection[] = sections.map((sec) => ({
    ...sec,
    blocks: sec.blocks.filter((b) => b.kind !== "constants"),
  }));

  cleaned.push({
    id: uid("const"),
    title: "Costanti, simboli e unità",
    blocks: [{ kind: "constants", items }],
  });
  return cleaned;
}

function dedupeFormulas(sections: SchemaSection[]): SchemaSection[] {
  const seen = new Set<string>();
  return sections.map((sec) => ({
    ...sec,
    blocks: sec.blocks.filter((b) => {
      if (b.kind !== "formula") return true;
      const key = b.latex.replace(/\s+/g, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  }));
}

/**
 * Full pipeline: outline → per-chapter generation → coverage review → merge.
 */
export async function generateSchemaDocument(input: {
  config: SchemaConfig;
  fileIds: string[];
  fileNames: string[];
  onProgress?: (message: string) => void;
}): Promise<SchemaDocument> {
  const key = getApiKey();
  const progress = input.onProgress ?? (() => undefined);

  progress("Identificazione degli argomenti…");
  const outline = await buildSchemaOutline(input);
  const subject = input.config.subject.trim() || outline.subject;

  // Cap chapters to keep Vercel time bounds, but keep breadth.
  const maxChapters =
    input.config.depth === "compatto" ? 14 : input.config.depth === "dettagliato" ? 16 : 14;
  const chapters = outline.chapters.slice(0, maxChapters);
  if (chapters.length === 0) {
    throw new Error("Nessun argomento da elaborare.");
  }

  const sections: SchemaSection[] = [];
  const failed: string[] = [];
  const notes: string[] = [];

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i]!;
    progress(`Estrazione formule: ${ch.title} (${i + 1}/${chapters.length})…`);
    try {
      const section = await generateChapterSection({
        apiKey: key,
        config: input.config,
        fileIds: input.fileIds,
        fileNames: input.fileNames,
        chapter: ch,
        subject,
      });
      if (section.blocks.length === 0) {
        failed.push(ch.title);
        continue;
      }
      sections.push(section);
    } catch (err) {
      console.error("[schemi] chapter error", ch.title, err);
      failed.push(ch.title);
    }
  }

  if (sections.length === 0) {
    throw new Error(
      "Nessuna sezione generata. Riprova oppure riduci il materiale.",
    );
  }

  progress("Revisione del formulario…");
  const missingIds = await reviewMissingChapters({
    apiKey: key,
    outline: { subject, chapters },
    sections,
  });

  for (const id of missingIds) {
    const ch = chapters.find((c) => c.id === id);
    if (!ch) continue;
    if (sections.some((s) => s.id === ch.id)) continue;
    progress(`Integrazione sezione mancante: ${ch.title}…`);
    try {
      const section = await generateChapterSection({
        apiKey: key,
        config: input.config,
        fileIds: input.fileIds,
        fileNames: input.fileNames,
        chapter: ch,
        subject,
      });
      sections.push(section);
    } catch (err) {
      console.error("[schemi] missing chapter retry failed", ch.title, err);
      failed.push(ch.title);
    }
  }

  // Order sections as in outline
  const order = new Map(chapters.map((c, i) => [c.id, i]));
  sections.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));

  let merged = dedupeFormulas(mergeConstants(sections));
  merged = merged.filter((s) => s.blocks.length > 0);

  if (failed.length > 0) {
    notes.push(
      `Sezioni non elaborate completamente: ${failed.join(", ")}. Il PDF non le include.`,
    );
  }

  // Refuse silently-incomplete when most chapters failed
  if (failed.length > 0 && failed.length >= Math.ceil(chapters.length * 0.5)) {
    throw new Error(
      `Generazione incompleta: troppe sezioni non elaborate (${failed.length}/${chapters.length}). Riprova.`,
    );
  }

  progress("Impaginazione del documento…");

  const docTypeLabel =
    input.config.docType === "formulario"
      ? "Formulario"
      : input.config.docType === "riassunto"
        ? "Riassunto"
        : input.config.docType === "schema"
          ? "Schema"
          : "Documento";

  const document: SchemaDocument = {
    id: uid("schema"),
    title: `${subject} — ${docTypeLabel}`,
    subject,
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    topics: chapters.map((c) => c.title),
    includeDiagrams: input.config.includeDiagrams,
    includeExamples: input.config.includeExamples,
    sections: merged,
    generatedAt: new Date().toISOString(),
    outlineTopics: chapters.map((c) => c.title),
    generationNotes: notes.length ? notes : undefined,
  };

  // Validate via parse round-trip to reuse sanitizers
  return parseSchemaDocument(document, {
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    includeDiagrams: input.config.includeDiagrams,
    includeExamples: input.config.includeExamples,
    topics: document.topics,
    subject,
  });
}

/** Topics/subject detection without full document generation. */
export async function analyzeMaterialTopics(input: {
  fileIds: string[];
  fileNames: string[];
}): Promise<{ subject: string; topics: string[] }> {
  if (input.fileIds.length === 0) {
    return { subject: "", topics: [] };
  }

  try {
    const outline = await buildSchemaOutline({
      config: {
        subject: "",
        topics: [],
        docType: "formulario",
        depth: "equilibrato",
        pageFormat: "a4-portrait",
        includeDiagrams: false,
        includeExamples: false,
      },
      fileIds: input.fileIds,
      fileNames: input.fileNames,
    });
    return {
      subject: outline.subject,
      topics: outline.chapters.map((c) => c.title).slice(0, 16),
    };
  } catch {
    return { subject: "", topics: [] };
  }
}
