import "server-only";

import { uploadToDeepSeek } from "@/lib/ripasso/deepseek";
import type { SchemaConfig } from "./types";
import { extractJsonObject } from "./validate";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

export type FormulaBriefItem = {
  title: string;
  /** Prefer Unicode math or plain latex without needing double-escape drama */
  formula: string;
  conditions?: string;
};

export type FormulaBriefSection = {
  title: string;
  formulas: FormulaBriefItem[];
  definitions?: { title: string; body: string }[];
  notes?: string[];
  constants?: {
    symbol: string;
    meaning: string;
    value?: string;
    unit?: string;
  }[];
};

export type FormulaBrief = {
  title: string;
  subject: string;
  topics: string[];
  pageTarget: 1 | 2;
  sections: FormulaBriefSection[];
};

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "DEEPSEEK_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
    );
  }
  return key;
}

function depthHint(depth: SchemaConfig["depth"]): string {
  if (depth === "compatto") {
    return "ESSENZIALE: 8–15 formule, preferisci pageTarget=1.";
  }
  if (depth === "dettagliato") {
    return "COMPLETO: 25–40 formule, pageTarget=1 o 2 (mai oltre).";
  }
  return "EQUILIBRATO: 15–25 formule, pageTarget=1 se basta altrimenti 2.";
}

function buildExtractPrompt(config: SchemaConfig, fileNames: string[]): string {
  const topics =
    config.topics.length > 0
      ? `Focus argomenti: ${config.topics.join(", ")}.`
      : "Seleziona i macro-argomenti centrali del materiale.";

  return `Sei un docente universitario. Analizza il materiale (${fileNames.join(", ") || "conoscenza STEM"}) e prepara un BRIEF COMPATTO per un formulario d'esame stampabile (cheat sheet).

Materia hint: ${config.subject || "rileva dal materiale"}
Tipo: ${config.docType}
${depthHint(config.depth)}
${topics}

OBIETTIVO DEL BRIEF:
Elenca SOLO ciò che deve finire in un formulario 1–2 pagine A4.
Priorità: formule utili agli esercizi, casi particolari importanti, condizioni essenziali, costanti/unità se servono.

ESCLUDI: dimostrazioni, esempi lunghi, teoria discorsiva, duplicati, prerequisiti non centrali.

Per ogni formula: titolo descrittivo breve + formula (Unicode preferito: ∇ ∂ ∫ ∑ π ε₀ × ·, oppure LaTeX semplice) + conditions solo se necessarie.

Restituisci SOLO JSON:
{
  "title": "Formulario di …",
  "subject": "…",
  "topics": ["…"],
  "pageTarget": 1,
  "sections": [
    {
      "title": "…",
      "formulas": [
        { "title": "…", "formula": "…", "conditions": "…" }
      ],
      "definitions": [{ "title": "…", "body": "…" }],
      "notes": ["…"],
      "constants": [
        { "symbol": "ε₀", "meaning": "…", "value": "…", "unit": "…" }
      ]
    }
  ]
}`;
}

function normalizeBrief(raw: unknown, config: SchemaConfig): FormulaBrief {
  if (!raw || typeof raw !== "object") {
    throw new Error("Brief DeepSeek non valido.");
  }
  const o = raw as Record<string, unknown>;
  const sectionsRaw = Array.isArray(o.sections) ? o.sections : [];
  const sections: FormulaBriefSection[] = [];

  for (const s of sectionsRaw) {
    if (!s || typeof s !== "object") continue;
    const sec = s as Record<string, unknown>;
    const title = String(sec.title ?? "").trim();
    if (!title) continue;

    const formulas: FormulaBriefItem[] = [];
    const formulasRaw = Array.isArray(sec.formulas) ? sec.formulas : [];
    for (const f of formulasRaw) {
      if (!f || typeof f !== "object") continue;
      const row = f as Record<string, unknown>;
      const ft = String(row.title ?? "").trim();
      const formula = String(
        row.formula ?? row.latex ?? row.latex_or_unicode ?? "",
      ).trim();
      if (!ft || !formula) continue;
      const conditions = String(row.conditions ?? "").trim();
      formulas.push({
        title: ft,
        formula,
        ...(conditions ? { conditions } : {}),
      });
    }

    const definitions: { title: string; body: string }[] = [];
    if (Array.isArray(sec.definitions)) {
      for (const d of sec.definitions) {
        if (!d || typeof d !== "object") continue;
        const row = d as Record<string, unknown>;
        const dt = String(row.title ?? "").trim();
        const body = String(row.body ?? "").trim();
        if (dt && body) definitions.push({ title: dt, body });
      }
    }

    const notes = Array.isArray(sec.notes)
      ? sec.notes.map((n) => String(n).trim()).filter(Boolean)
      : [];

    const constants: FormulaBriefSection["constants"] = [];
    if (Array.isArray(sec.constants)) {
      for (const c of sec.constants) {
        if (!c || typeof c !== "object") continue;
        const row = c as Record<string, unknown>;
        const symbol = String(row.symbol ?? "").trim();
        const meaning = String(row.meaning ?? "").trim();
        if (!symbol || !meaning) continue;
        constants.push({
          symbol,
          meaning,
          ...(String(row.value ?? "").trim()
            ? { value: String(row.value).trim() }
            : {}),
          ...(String(row.unit ?? "").trim()
            ? { unit: String(row.unit).trim() }
            : {}),
        });
      }
    }

    if (formulas.length === 0 && definitions.length === 0 && !constants?.length) {
      continue;
    }
    sections.push({
      title,
      formulas,
      ...(definitions.length ? { definitions } : {}),
      ...(notes.length ? { notes } : {}),
      ...(constants && constants.length ? { constants } : {}),
    });
  }

  if (sections.length === 0) {
    throw new Error("DeepSeek non ha estratto sezioni utili. Riprova.");
  }

  const pageTarget = Number(o.pageTarget) === 2 ? 2 : 1;
  const topics = Array.isArray(o.topics)
    ? o.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
    : config.topics;

  return {
    title:
      String(o.title ?? "").trim() ||
      `Formulario — ${config.subject || "STEM"}`,
    subject: String(o.subject ?? "").trim() || config.subject || "Materia",
    topics,
    pageTarget,
    sections: sections.slice(0, 8),
  };
}

async function deepSeekChatJson(input: {
  system: string;
  userParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  >;
  maxTokens?: number;
}): Promise<unknown> {
  const key = getApiKey();
  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: 0.2,
    max_tokens: input.maxTokens ?? 4000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: input.system },
      { role: "user", content: input.userParts },
    ],
  };

  let res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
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
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    }
    if (!res.ok) {
      const detail2 = await res.text().catch(() => "");
      throw new Error(
        `DeepSeek fallito (${res.status}). ${(detail2 || detail).slice(0, 200)}`,
      );
    }
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("DeepSeek ha restituito una risposta vuota.");
  return extractJsonObject(content);
}

async function uploadSourceFiles(
  files: { buffer: Buffer; fileName: string; contentType: string }[],
): Promise<string[]> {
  const fileIds: string[] = [];
  for (const f of files) {
    const name = f.fileName.toLowerCase();
    const isPdf =
      f.contentType === "application/pdf" || name.endsWith(".pdf");
    const purpose = isPdf ? "rich_layout_recognition" : "user_data";
    const blob = new Blob([new Uint8Array(f.buffer)], {
      type: f.contentType || "application/octet-stream",
    });
    const id = await uploadToDeepSeek(blob, f.fileName, purpose);
    fileIds.push(id);
  }
  return fileIds;
}

/** Light topic scan for the Schemi config step (DeepSeek only — cheap). */
export async function analyzeTopicsWithDeepSeek(input: {
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<{ subject: string; topics: string[] }> {
  if (input.files.length === 0) return { subject: "", topics: [] };

  const fileIds = await uploadSourceFiles(input.files.slice(0, 2));
  const raw = await deepSeekChatJson({
    system:
      "Estrai materia universitaria e max 10 argomenti per un formulario. Solo JSON.",
    maxTokens: 800,
    userParts: [
      ...fileIds.map((file_id) => ({ type: "file" as const, file_id })),
      {
        type: "text",
        text: 'Analizza il materiale e restituisci JSON: {"subject":"...","topics":["..."]}',
      },
    ],
  });

  if (!raw || typeof raw !== "object") return { subject: "", topics: [] };
  const o = raw as Record<string, unknown>;
  return {
    subject: typeof o.subject === "string" ? o.subject.trim() : "",
    topics: Array.isArray(o.topics)
      ? o.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
      : [],
  };
}

/**
 * DeepSeek scans source material and returns a compact formula brief
 * for OpenAI Code Interpreter (no need to send the full PDF to OpenAI).
 */
export async function extractFormulaBriefWithDeepSeek(input: {
  config: SchemaConfig;
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<FormulaBrief> {
  const fileIds = await uploadSourceFiles(input.files);
  const prompt = buildExtractPrompt(
    input.config,
    input.files.map((f) => f.fileName),
  );

  const contentParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  > = [
    ...fileIds.map((file_id) => ({ type: "file" as const, file_id })),
    { type: "text" as const, text: prompt },
  ];

  if (fileIds.length === 0) {
    contentParts.unshift({
      type: "text",
      text: `Nessun file: costruisci un brief standard universitario su «${input.config.subject || "STEM"}».`,
    });
  }

  try {
    const raw = await deepSeekChatJson({
      system:
        "Estrattore di formulari. Solo JSON compatto per un cheat sheet 1–2 pagine. Niente markdown.",
      userParts: contentParts,
      maxTokens: 6000,
    });
    return normalizeBrief(raw, input.config);
  } catch (err) {
    console.error("[schemi/extract-brief] parse failed", err);
    if (err instanceof Error && /DeepSeek fallito|risposta vuota/i.test(err.message)) {
      throw err;
    }
    throw new Error(
      "Impossibile leggere il brief delle formule da DeepSeek. Riprova.",
    );
  }
}
