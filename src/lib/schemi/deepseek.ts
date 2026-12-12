import "server-only";

import { uploadToDeepSeek as uploadToDeepSeekBase } from "@/lib/ripasso/deepseek";
import type {
  SchemaBlock,
  SchemaConfig,
  SchemaDepth,
  SchemaDocument,
  SchemaSection,
} from "./types";
import { extractJsonObject, parseSchemaDocument } from "./validate";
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

function depthBudget(depth: SchemaDepth): {
  pages: string;
  formulas: string;
  sections: string;
  maxFormulas: number;
  maxSections: number;
  maxTokens: number;
} {
  if (depth === "compatto") {
    return {
      pages: "preferisci 1 pagina A4, mai oltre 2",
      formulas: "8–15 formule distinte",
      sections: "2–4 sezioni",
      maxFormulas: 15,
      maxSections: 4,
      maxTokens: 3500,
    };
  }
  if (depth === "dettagliato") {
    return {
      pages: "1–2 pagine A4 dense, mai oltre 2",
      formulas: "25–40 formule distinte",
      sections: "4–6 sezioni",
      maxFormulas: 40,
      maxSections: 6,
      maxTokens: 5500,
    };
  }
  return {
    pages: "1 pagina se basta, altrimenti 2; mai oltre 2",
    formulas: "15–25 formule distinte",
    sections: "3–5 sezioni",
    maxFormulas: 25,
    maxSections: 5,
    maxTokens: 4500,
  };
}

function buildCompactPrompt(config: SchemaConfig, fileNames: string[]): string {
  const budget = depthBudget(config.depth);
  const materials =
    fileNames.length > 0
      ? `Materiale: ${fileNames.join(", ")}. Priorità al contenuto del file.`
      : `Nessun file: usa conoscenza universitaria consolidata STEM su «${config.subject || "l'argomento"}».`;

  const topics =
    config.topics.length > 0
      ? `Focus argomenti: ${config.topics.join(", ")}.`
      : "Seleziona solo i macro-argomenti centrali del materiale.";

  return `Crea un FORMULARIO d'esame universitario compatto (cheat sheet stampabile).

NON è un riassunto, NON è una trascrizione degli appunti, NON è un libro.
È un foglio di riferimento con le formule più utili per esercizi e ripasso rapido.

${materials}
Materia: ${config.subject || "rileva dal materiale"}
${topics}
Tipo: ${config.docType}
Vincolo ASSOLUTO: ${budget.pages}. Niente copertina. Inizia subito con le formule.
Obiettivo densità: ${budget.formulas}, ${budget.sections}.

Includi solo:
- Formule fondamentali
- Casi particolari importanti per gli esercizi
- Definizioni matematiche essenziali (brevissime)
- Condizioni di validità solo se necessarie (1 riga)
- Costanti/unità se servono negli esercizi

Escludi:
- Dimostrazioni, derivazioni, esempi lunghi
- Teoria discorsiva, osservazioni ripetute
- Prerequisiti non centrali
- Duplicati della stessa formula
- sourcePages su ogni box (ometti)

Ogni formula: title breve + latex + conditions solo se serve.
Raggruppa formule correlate nella stessa sezione.
Mantieni la notazione del materiale quando possibile.
Non inventare formule assenti dal materiale.

LaTeX JSON: backslash DOPPI (es. "\\\\nabla", "\\\\frac{a}{b}", "\\\\in", "\\\\sum", "\\\\cdot").
Niente unicode al posto dei comandi. Math solo in "latex" o tra $...$ nel testo.

JSON:
{
  "title":"...",
  "subject":"...",
  "docType":"${config.docType}",
  "depth":"${config.depth}",
  "topics":[],
  "pageEstimate":1,
  "sections":[
    {
      "id":"s1",
      "title":"...",
      "blocks":[
        {"kind":"formula","title":"...","latex":"...","conditions":"..."},
        {"kind":"definition","title":"...","body":"..."},
        {"kind":"note","body":"..."},
        {"kind":"constants","items":[{"symbol":"...","meaning":"...","value":"...","unit":"..."}]}
      ]
    }
  ]
}`;
}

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
          `Generazione fallita (${res.status}). ${summarizeApiError(detail2 || detail)}`,
        );
      }
    } else {
      throw new Error(
        `Generazione fallita (${res.status}). ${summarizeApiError(detail)}`,
      );
    }
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Risposta vuota dal modello.");
  return content;
}

function blockWeight(b: SchemaBlock): number {
  switch (b.kind) {
    case "formula":
      return 3;
    case "definition":
    case "theorem":
      return 2;
    case "constants":
      return 2;
    case "table":
      return 2;
    case "note":
    case "example":
      return 1;
    case "list":
      return 1;
    case "paragraph":
      return 1;
    case "heading":
      return 0;
    default:
      return 1;
  }
}

/** Hard trim so the sheet fits ~1–2 A4 pages. */
export function compactDocumentForPrint(doc: SchemaDocument): SchemaDocument {
  const budget = depthBudget(doc.depth);
  const seenLatex = new Set<string>();
  const sections: SchemaSection[] = [];

  for (const sec of doc.sections.slice(0, budget.maxSections)) {
    const blocks: SchemaBlock[] = [];
    for (const b of sec.blocks) {
      if (b.kind === "example") continue;
      if (b.kind === "paragraph" && b.text.length > 180) continue;
      if (b.kind === "note" && b.body.length > 160) {
        blocks.push({ kind: "note", body: `${b.body.slice(0, 157)}…` });
        continue;
      }
      if (b.kind === "formula") {
        const key = b.latex.replace(/\s+/g, "");
        if (seenLatex.has(key)) continue;
        seenLatex.add(key);
        blocks.push({
          kind: "formula",
          latex: b.latex,
          title: b.title,
          conditions: b.conditions
            ? b.conditions.slice(0, 120)
            : undefined,
          // Drop per-box page refs for density
          renderWarning: b.renderWarning,
        });
        continue;
      }
      blocks.push(b);
    }
    if (blocks.length) sections.push({ ...sec, sourcePages: undefined, blocks });
  }

  // Global formula cap: drop lowest-priority tails (notes first, then extras)
  let formulaCount = sections.reduce(
    (n, s) => n + s.blocks.filter((b) => b.kind === "formula").length,
    0,
  );
  while (formulaCount > budget.maxFormulas) {
    let removed = false;
    outer: for (let i = sections.length - 1; i >= 0; i--) {
      const sec = sections[i]!;
      for (let j = sec.blocks.length - 1; j >= 0; j--) {
        if (sec.blocks[j]!.kind === "formula") {
          sec.blocks.splice(j, 1);
          formulaCount -= 1;
          removed = true;
          break outer;
        }
      }
    }
    if (!removed) break;
  }

  // Weight budget ~ two dense columns on 2 pages
  const maxWeight = doc.depth === "compatto" ? 42 : doc.depth === "dettagliato" ? 90 : 65;
  let weight = 0;
  const capped: SchemaSection[] = [];
  for (const sec of sections) {
    const kept: SchemaBlock[] = [];
    for (const b of sec.blocks) {
      const w = blockWeight(b);
      if (weight + w > maxWeight) break;
      kept.push(b);
      weight += w;
    }
    if (kept.length) capped.push({ ...sec, blocks: kept });
    if (weight >= maxWeight) break;
  }

  return {
    ...doc,
    sections: capped.length ? capped : sections.slice(0, 1),
    pageEstimate: doc.depth === "compatto" ? 1 : 2,
    generationNotes: undefined,
  };
}

/**
 * Single-shot compact formulario generation (cheat sheet, max 2 pages).
 */
export async function generateSchemaDocument(input: {
  config: SchemaConfig;
  fileIds: string[];
  fileNames: string[];
  onProgress?: (message: string) => void;
}): Promise<SchemaDocument> {
  const key = getApiKey();
  const progress = input.onProgress ?? (() => undefined);
  const budget = depthBudget(input.config.depth);

  progress("Estrazione formule dal materiale…");

  const prompt = buildCompactPrompt(input.config, input.fileNames);
  const contentParts: ContentPart[] = [
    ...input.fileIds.map((file_id) => ({ type: "file" as const, file_id })),
    { type: "text" as const, text: prompt },
  ];

  const defaults = {
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    includeDiagrams: input.config.includeDiagrams,
    includeExamples: false, // cheat sheets: no examples
    topics: input.config.topics,
    subject: input.config.subject,
  };

  let content = await callModel({
    apiKey: key,
    system:
      "Docente universitario. Produci SOLO un formulario d'esame compatto in JSON valido (max 2 pagine A4). LaTeX con backslash doppi.",
    contentParts,
    temperature: 0.2,
    maxTokens: budget.maxTokens,
  });

  let doc: SchemaDocument;
  try {
    doc = parseSchemaDocument(extractJsonObject(content), defaults);
  } catch (firstErr) {
    console.error("[schemi] parse failed, one compact retry", firstErr);
    progress("Ricompatto il risultato…");
    content = await callModel({
      apiKey: key,
      system:
        "JSON formulario compatto. Max 2 pagine. Poche sezioni. Escape LaTeX impeccabile.",
      contentParts: [
        ...contentParts,
        {
          type: "text",
          text: "RETRY: più corto. Max 4 sezioni, max 20 formule. Solo JSON valido.",
        },
      ],
      temperature: 0.1,
      maxTokens: Math.min(3500, budget.maxTokens),
    });
    doc = parseSchemaDocument(extractJsonObject(content), defaults);
  }

  progress("Compatto a massimo 2 pagine…");
  return compactDocumentForPrint(doc);
}

/** Topic detection — single light call. */
export async function analyzeMaterialTopics(input: {
  fileIds: string[];
  fileNames: string[];
}): Promise<{ subject: string; topics: string[] }> {
  if (input.fileIds.length === 0) return { subject: "", topics: [] };

  const key = getApiKey();
  try {
    const content = await callModel({
      apiKey: key,
      system: "Estrai materia e argomenti. Solo JSON.",
      contentParts: [
        ...input.fileIds.map((file_id) => ({ type: "file" as const, file_id })),
        {
          type: "text",
          text: `Analizza (${input.fileNames.join(", ")}) e restituisci:\n{"subject":"...","topics":["..."]}\nMax 10 argomenti utili per un formulario. Italiano.`,
        },
      ],
      temperature: 0.2,
      maxTokens: 1200,
    });
    const parsed = extractJsonObject(content) as {
      subject?: unknown;
      topics?: unknown;
    };
    return {
      subject: typeof parsed.subject === "string" ? parsed.subject.trim() : "",
      topics: Array.isArray(parsed.topics)
        ? parsed.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
        : [],
    };
  } catch {
    return { subject: "", topics: [] };
  }
}
