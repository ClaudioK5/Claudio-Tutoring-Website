import "server-only";

import { extractJsonObject, parseGeneratedQuiz } from "./validate";
import type { QuizMode, QuizSession } from "./types";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

const MAX_FILE_BYTES = 12 * 1024 * 1024;

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "DEEPSEEK_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
    );
  }
  return key;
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
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File troppo grande (max 12 MB).");
  }

  const isPdf =
    type === "application/pdf" || name.endsWith(".pdf");
  const isImage =
    type.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(name);
  const isText =
    type.startsWith("text/") ||
    name.endsWith(".txt") ||
    name.endsWith(".md");

  if (isPdf) return { purpose: "rich_layout_recognition", kind: "document" };
  if (isImage) return { purpose: "user_data", kind: "image" };
  if (isText) return { purpose: "user_data", kind: "text" };

  throw new Error("Formato non supportato. Usa PDF, PNG, JPG, WEBP, TXT o MD.");
}

export async function uploadToDeepSeek(
  file: Blob,
  filename: string,
  purpose: "rich_layout_recognition" | "user_data",
): Promise<string> {
  const key = getApiKey();
  const form = new FormData();
  // DeepSeek requires purpose before file in multipart
  form.append("purpose", purpose);
  form.append("file", file, filename);
  form.append("expires_after[anchor]", "created_at");
  form.append("expires_after[seconds]", "86400");

  const res = await fetch(`${DEEPSEEK_BASE}/files`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Upload DeepSeek fallito (${res.status}). ${summarizeApiError(detail)}`,
    );
  }

  const data = (await res.json()) as { id?: string };
  if (!data.id) throw new Error("DeepSeek non ha restituito un file_id.");
  return data.id;
}

function buildPrompt(input: {
  mode: QuizMode;
  questionCount: number;
  focusTopics?: string[];
  fileName: string;
}): string {
  const focus =
    input.focusTopics && input.focusTopics.length > 0
      ? `Concentrati SOLO su questi argomenti deboli (lacune): ${input.focusTopics.join(", ")}.`
      : "Copri i temi principali presenti nel materiale in modo bilanciato.";

  return `Sei un tutor universitario italiano (ClaudioTutoring). Analizza il materiale caricato ("${input.fileName}") e genera un QUIZ DI TEORIA interattivo.

OBIETTIVO: verificare definizioni, teoremi, ipotesi, formule e ragionamento concettuale — NON esercizi lunghi di calcolo.

${focus}

Genera esattamente ${input.questionCount} domande miste. Usa varietà di tipi:
- multiple_choice
- true_false
- multiple_correct
- definition
- theorem
- formula
- conceptual
- short_numeric (solo se ha senso; risposta breve)

Regole:
- Lingua: italiano
- Domande chiare, livello universitario
- Ogni domanda ha una spiegazione concisa (1-3 frasi) utile per imparare
- Per true_false usa options ["Vero","Falso"] e correctIndexes [0] o [1]
- correctIndexes sono indici 0-based nelle options
- topicTitle deve essere un argomento reale estratto dal materiale
- Non inventare contenuti assenti dal materiale; resta fedele al testo/figure

Rispondi SOLO con JSON valido in questo schema:
{
  "subjectTitle": "string",
  "topics": [{ "id": "slug", "title": "Titolo" }],
  "questions": [
    {
      "type": "multiple_choice",
      "prompt": "...",
      "options": ["A","B","C","D"],
      "correctIndexes": [0],
      "correctText": "",
      "explanation": "...",
      "topicId": "slug",
      "topicTitle": "Titolo"
    }
  ]
}`;
}

export async function generateQuizFromFileId(input: {
  fileId: string;
  fileName: string;
  mode: QuizMode;
  questionCount?: number;
  focusTopics?: string[];
}): Promise<QuizSession> {
  const key = getApiKey();
  const questionCount = Math.min(Math.max(input.questionCount ?? 8, 5), 12);
  const mode: QuizMode =
    input.focusTopics && input.focusTopics.length > 0 ? "lacune" : input.mode;

  const prompt = buildPrompt({
    mode,
    questionCount,
    focusTopics: input.focusTopics,
    fileName: input.fileName,
  });

  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.55,
      messages: [
        {
          role: "system",
          content:
            "Sei un generatore di quiz teorici universitari. Rispondi solo con JSON valido, senza markdown.",
        },
        {
          role: "user",
          content: [
            { type: "file", file_id: input.fileId },
            { type: "text", text: prompt },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Generazione quiz fallita (${res.status}). ${summarizeApiError(detail)}`,
    );
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Risposta vuota dal modello.");

  const parsed = parseGeneratedQuiz(extractJsonObject(content));

  return {
    id: uid("session"),
    createdAt: new Date().toISOString(),
    mode,
    deepseekFileId: input.fileId,
    uploadedFileName: input.fileName,
    subjectTitle: parsed.subjectTitle,
    topicIds: parsed.topics.map((t) => t.id),
    topics: parsed.topics,
    questions: parsed.questions.slice(0, questionCount),
    answers: [],
  };
}

function summarizeApiError(detail: string): string {
  if (!detail) return "Riprova tra poco.";
  try {
    const json = JSON.parse(detail) as {
      error?: { message?: string };
      message?: string;
    };
    return json.error?.message || json.message || detail.slice(0, 180);
  } catch {
    return detail.slice(0, 180);
  }
}
