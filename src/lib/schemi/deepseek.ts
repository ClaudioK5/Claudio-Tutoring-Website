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

  const sectionBudget =
    config.depth === "compatto" ? "3-5 sezioni, blocchi essenziali" :
    config.depth === "dettagliato" ? "5-8 sezioni, ancora compatte" :
    "4-6 sezioni";

  return `Genera un documento didattico universitario italiano (ClaudioTutoring) in JSON.

${materials}
Materia: ${config.subject || "rileva dal materiale"}
${topics}
Tipo: ${config.docType} — ${typeGuide[config.docType]}
Livello: ${config.depth} — ${depthGuide[config.depth]} (${sectionBudget})
Esempi: ${config.includeExamples ? "pochi e brevi" : "no"}
Schemi/grafici testuali: ${config.includeDiagrams ? "solo se utili, in note" : "no"}

Regole: italiano; non inventare formule; priorità al materiale; LaTeX SOLO nel campo "latex" (senza $) con backslash raddoppiati per JSON (es. \\\\frac{a}{b}); niente markdown fuori dal JSON; sii conciso; chiudi sempre tutte le parentesi.

JSON:
{"title":"","subject":"","docType":"${config.docType}","depth":"${config.depth}","topics":[],"pageEstimate":2,"sections":[{"id":"","title":"","blocks":[{"kind":"formula","latex":""},{"kind":"definition","title":"","body":""},{"kind":"theorem","title":"","body":""},{"kind":"paragraph","text":""},{"kind":"note","body":""},{"kind":"list","items":[]},{"kind":"table","headers":[],"rows":[]},{"kind":"constants","items":[{"symbol":"","meaning":"","unit":""}]}]}]}`;
}

async function callSchemaModel(input: {
  apiKey: string;
  contentParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  >;
  temperature: number;
  maxTokens: number;
}): Promise<string> {
  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: input.temperature,
    max_tokens: input.maxTokens,
    messages: [
      {
        role: "system",
        content:
          "Generatore di schemi/formulari universitari. Rispondi SOLO con un unico oggetto JSON valido, senza markdown e senza testo fuori dal JSON. Chiudi sempre arrays e objects.",
      },
      {
        role: "user",
        content: input.contentParts,
      },
    ],
  };

  // Prefer enforced JSON when the API supports it.
  body.response_format = { type: "json_object" };

  let res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  // Fallback if response_format is rejected by the model/endpoint.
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
          `Generazione schema fallita (${res.status}). ${summarizeApiError(detail2 || detail)}`,
        );
      }
    } else {
      throw new Error(
        `Generazione schema fallita (${res.status}). ${summarizeApiError(detail)}`,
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

async function repairBrokenJsonWithModel(
  apiKey: string,
  broken: string,
): Promise<string> {
  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      max_tokens: 8000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Sei un riparatore JSON. Restituisci SOLO un oggetto JSON valido, senza markdown.",
        },
        {
          role: "user",
          content: `Ripara questo JSON troncato o invalido e restituisci l'oggetto completo valido:\n\n${broken.slice(0, 12000)}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    // Retry without response_format
    const res2 = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_tokens: 8000,
        messages: [
          {
            role: "system",
            content:
              "Sei un riparatore JSON. Restituisci SOLO un oggetto JSON valido, senza markdown.",
          },
          {
            role: "user",
            content: `Ripara questo JSON e restituisci solo JSON valido:\n\n${broken.slice(0, 12000)}`,
          },
        ],
      }),
    });
    if (!res2.ok) {
      throw new Error("Riparazione JSON fallita.");
    }
    const completion2 = (await res2.json()) as {
      choices?: { message?: { content?: string | null } }[];
    };
    const content2 = completion2.choices?.[0]?.message?.content;
    if (!content2) throw new Error("Riparazione JSON vuota.");
    return content2;
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Riparazione JSON vuota.");
  return content;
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

  const defaults = {
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    includeDiagrams: input.config.includeDiagrams,
    includeExamples: input.config.includeExamples,
    topics: input.config.topics,
    subject: input.config.subject,
  };

  let content = await callSchemaModel({
    apiKey: key,
    contentParts,
    temperature: 0.25,
    maxTokens: 8000,
  });

  try {
    return parseSchemaDocument(extractJsonObject(content), defaults);
  } catch (firstErr) {
    console.error("[schemi] JSON parse failed, attempting repair", firstErr);
    try {
      const repaired = await repairBrokenJsonWithModel(key, content);
      return parseSchemaDocument(extractJsonObject(repaired), defaults);
    } catch (repairErr) {
      console.error("[schemi] JSON repair failed, retrying generation", repairErr);
      // Second full generation, more conservative
      content = await callSchemaModel({
        apiKey: key,
        contentParts: [
          ...contentParts,
          {
            type: "text",
            text: "IMPORTANTE: output JSON più corto e sicuramente valido. Massimo 4 sezioni. Escape corretto dei backslash LaTeX.",
          },
        ],
        temperature: 0.1,
        maxTokens: 6000,
      });
      return parseSchemaDocument(extractJsonObject(content), defaults);
    }
  }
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
