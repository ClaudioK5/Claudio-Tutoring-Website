import "server-only";

import { uploadToDeepSeek } from "@/lib/ripasso/deepseek";
import { extractJsonObject } from "@/lib/schemi/validate";
import type { EserciziarioConfig } from "./types";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

export type ExerciseBrief = {
  title: string;
  subject: string;
  topics: string[];
  notationNotes: string;
  exercisePatterns: string[];
  difficultySignals: string;
  methods: string[];
};

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) throw new Error("Servizio di analisi non configurato.");
  return key;
}

function normalizeBrief(raw: unknown, config: EserciziarioConfig): ExerciseBrief {
  if (!raw || typeof raw !== "object") {
    throw new Error("Analisi del materiale non valida.");
  }
  const o = raw as Record<string, unknown>;
  const arr = (v: unknown) =>
    Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];

  return {
    title: String(o.title ?? "").trim() || `Brief — ${config.topic}`,
    subject: String(o.subject ?? "").trim() || config.subject,
    topics: arr(o.topics).slice(0, 16),
    notationNotes: String(o.notationNotes ?? o.notation ?? "").trim(),
    exercisePatterns: arr(o.exercisePatterns || o.patterns).slice(0, 12),
    difficultySignals: String(o.difficultySignals ?? o.difficulty ?? "").trim(),
    methods: arr(o.methods).slice(0, 12),
  };
}

/**
 * Compact academic brief for OpenAI (no full source PDF to OpenAI).
 */
export async function extractExerciseBriefWithDeepSeek(input: {
  config: EserciziarioConfig;
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<ExerciseBrief> {
  if (input.files.length === 0) {
    throw new Error("Nessun materiale da analizzare.");
  }

  const key = getApiKey();
  const fileIds: string[] = [];
  for (const f of input.files) {
    const isPdf =
      f.contentType === "application/pdf" ||
      f.fileName.toLowerCase().endsWith(".pdf");
    const blob = new Blob([new Uint8Array(f.buffer)], {
      type: f.contentType || "application/octet-stream",
    });
    fileIds.push(
      await uploadToDeepSeek(
        blob,
        f.fileName,
        isPdf ? "rich_layout_recognition" : "user_data",
      ),
    );
  }

  const prompt = `Analizza il materiale universitario e produci un BRIEF ACCADEMICO COMPATTO per generare esercizi ORIGINALI (non copiare le tracce).

Materia form: ${input.config.subject}
Argomento form: ${input.config.topic}
Difficoltà form: ${input.config.difficulty}

Estrai: argomenti, notazione tipica del professore, tipi di esercizio, segnali di difficoltà, metodi di soluzione attesi.

Solo JSON:
{
  "title": "…",
  "subject": "…",
  "topics": ["…"],
  "notationNotes": "…",
  "exercisePatterns": ["…"],
  "difficultySignals": "…",
  "methods": ["…"]
}`;

  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: 0.2,
    max_tokens: 3500,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Analista accademico. Solo JSON compatto per eserciziari. Non copiare esercizi interi.",
      },
      {
        role: "user",
        content: [
          ...fileIds.map((file_id) => ({ type: "file" as const, file_id })),
          { type: "text" as const, text: prompt },
        ],
      },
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
        `Analisi fallita (${res.status}). ${(detail2 || detail).slice(0, 200)}`,
      );
    }
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Analisi del materiale vuota. Riprova.");

  try {
    return normalizeBrief(extractJsonObject(content), input.config);
  } catch {
    throw new Error("Impossibile leggere l'analisi del materiale. Riprova.");
  }
}
