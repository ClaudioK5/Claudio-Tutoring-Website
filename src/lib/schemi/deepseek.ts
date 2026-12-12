import "server-only";

import { uploadToDeepSeek as uploadToDeepSeekBase } from "@/lib/ripasso/deepseek";
import type { SchemaConfig, SchemaDocument } from "./types";
import { extractJsonObject, parseSchemaDocument } from "./validate";
import { SCHEMI_MAX_FILE_BYTES } from "./limits";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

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

function buildPrompt(config: SchemaConfig, fileNames: string[]): string {
  const materials =
    fileNames.length > 0
      ? `Materiale caricato: ${fileNames.join(", ")}. Priorità assoluta al contenuto di questi file.`
      : "Nessun file caricato: usa conoscenza accademica consolidata universitaria STEM.";

  const topics =
    config.topics.length > 0
      ? `Argomenti richiesti: ${config.topics.join(", ")}.`
      : "Seleziona gli argomenti principali rilevanti.";

  const typeGuide: Record<string, string> = {
    formulario:
      "Solo formule, relazioni, costanti, unità e condizioni di applicabilità. Densità alta, poco testo.",
    schema:
      "Definizioni, teoremi, concetti fondamentali e relazioni logiche. Spiegazioni essenziali.",
    riassunto:
      "Sintesi strutturata e concisa del materiale, organizzata per argomenti.",
    completo:
      "Mix di formule, teoria, tabelle/costanti e brevi spiegazioni essenziali.",
  };

  const depthGuide: Record<string, string> = {
    compatto: "Massima densità: solo l'essenziale, poche frasi.",
    equilibrato: "Formule + spiegazione sufficiente per ripassare.",
    dettagliato: "Più teoria di supporto, senza diventare un libro.",
  };

  return `Sei un tutor universitario italiano (ClaudioTutoring). Genera il contenuto strutturato di un documento didattico stampabile.

${materials}
Materia: ${config.subject || "da rilevare dal materiale"}
${topics}
Tipologia: ${config.docType} — ${typeGuide[config.docType]}
Livello: ${config.depth} — ${depthGuide[config.depth]}
Formato stampa: ${config.pageFormat}
Includi esempi applicativi: ${config.includeExamples ? "sì, brevi" : "no"}
Includi indicazioni per grafici/schemi: ${config.includeDiagrams ? "sì, descrivi schemi utili nei blocchi nota/esempio (niente immagini binarie)" : "no"}

REGOLE:
- Lingua: italiano
- NON inventare formule. Se non sei sicuro, ometti o segnala in una nota.
- Priorità al materiale caricato quando presente
- Matematica SOLO in LaTeX nei campi dedicati (latex) o in $...$ / $$...$$ nel testo
- Organizza in sezioni chiare per argomento
- Evita ripetizioni e titoli inutilmente lunghi
- Non rispondere come chatbot: solo JSON

Rispondi SOLO con JSON valido:
{
  "title": "string",
  "subject": "string",
  "docType": "formulario|schema|riassunto|completo",
  "depth": "compatto|equilibrato|dettagliato",
  "topics": ["..."],
  "pageEstimate": 2,
  "sections": [
    {
      "id": "slug",
      "title": "Titolo sezione",
      "blocks": [
        { "kind": "paragraph", "text": "..." },
        { "kind": "formula", "latex": "E=mc^2", "caption": "opzionale" },
        { "kind": "definition", "title": "...", "body": "..." },
        { "kind": "theorem", "title": "...", "body": "..." },
        { "kind": "note", "body": "..." },
        { "kind": "example", "title": "...", "body": "..." },
        { "kind": "list", "ordered": false, "items": ["..."] },
        { "kind": "table", "headers": ["A","B"], "rows": [["1","2"]], "caption": "..." },
        { "kind": "constants", "items": [{ "symbol": "k", "meaning": "...", "unit": "..." }] },
        { "kind": "heading", "level": 3, "text": "Sottosezione" }
      ]
    }
  ]
}`;
}

export async function generateSchemaDocument(input: {
  config: SchemaConfig;
  fileIds: string[];
  fileNames: string[];
}): Promise<SchemaDocument> {
  const key = getApiKey();
  const prompt = buildPrompt(input.config, input.fileNames);

  const contentParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  > = [
    ...input.fileIds.map((fileId) => ({ type: "file" as const, file_id: fileId })),
    { type: "text" as const, text: prompt },
  ];

  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.35,
      messages: [
        {
          role: "system",
          content:
            "Sei un generatore di schemi e formulari universitari. Rispondi solo con JSON valido, senza markdown.",
        },
        {
          role: "user",
          content: contentParts,
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Generazione schema fallita (${res.status}). ${summarizeApiError(detail)}`,
    );
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Risposta vuota dal modello.");

  return parseSchemaDocument(extractJsonObject(content), {
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    includeDiagrams: input.config.includeDiagrams,
    includeExamples: input.config.includeExamples,
    topics: input.config.topics,
    subject: input.config.subject,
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

  const key = getApiKey();
  const prompt = `Analizza il materiale (${input.fileNames.join(", ")}) e restituisci SOLO JSON:
{ "subject": "nome materia universitaria", "topics": ["argomento1", "argomento2", ...] }
Massimo 12 argomenti, specifici e utili per un formulario/schema. Lingua italiana.`;

  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: "Estrai materia e argomenti. Solo JSON.",
        },
        {
          role: "user",
          content: [
            ...input.fileIds.map((file_id) => ({
              type: "file" as const,
              file_id,
            })),
            { type: "text" as const, text: prompt },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    return { subject: "", topics: [] };
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) return { subject: "", topics: [] };

  try {
    const parsed = extractJsonObject(content) as {
      subject?: unknown;
      topics?: unknown;
    };
    const subject = typeof parsed.subject === "string" ? parsed.subject.trim() : "";
    const topics = Array.isArray(parsed.topics)
      ? parsed.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
      : [];
    return { subject, topics };
  } catch {
    return { subject: "", topics: [] };
  }
}
