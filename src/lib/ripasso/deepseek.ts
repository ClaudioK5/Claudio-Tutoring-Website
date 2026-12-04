import "server-only";

import {
  clampRipassoQuestionCount,
  RIPASSO_DEFAULT_QUESTION_COUNT,
  RIPASSO_MAX_FILE_BYTES,
} from "./limits";
import { extractJsonObject, parseGeneratedQuiz } from "./validate";
import type { QuizMode, QuizSession } from "./types";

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
  if (file.size > RIPASSO_MAX_FILE_BYTES) {
    throw new Error("File troppo grande (max 100 MB per file).");
  }

  const isPdf = type === "application/pdf" || name.endsWith(".pdf");
  const isImage =
    type.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(name);
  const isText =
    type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md");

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
  fileNames: string[];
}): string {
  const focus =
    input.focusTopics && input.focusTopics.length > 0
      ? `Concentrati SOLO su questi argomenti deboli (lacune): ${input.focusTopics.join(", ")}.`
      : "Copri i temi principali presenti nel materiale in modo bilanciato.";

  const materials = input.fileNames.join(", ");

  return `Sei un tutor universitario italiano (ClaudioTutoring). Analizza il materiale caricato (${materials}) e genera un QUIZ DI TEORIA interattivo.

OBIETTIVO: verificare definizioni, teoremi, ipotesi, formule e ragionamento concettuale — NON esercizi lunghi di calcolo.

${focus}

Genera esattamente ${input.questionCount} domande miste. Usa varietà di tipi:
- multiple_choice (4 opzioni, UNA sola corretta)
- true_false
- definition
- theorem
- formula
- conceptual
- short_numeric (solo se ha senso; risposta breve)

VIETATO: domande a risposta multipla corretta (niente "seleziona tutte"). Ogni domanda ha esattamente UNA risposta corretta.

Regole:
- Lingua: italiano
- Domande chiare, livello universitario
- Ogni domanda ha una spiegazione concisa (1-3 frasi) utile per imparare
- Ogni domanda ha un campo "hint": suggerimento breve (1 frase) che AIUTA a ragionare SENZA rivelare la risposta corretta, senza dire "rileggi il materiale", senza citare quale opzione è giusta
- Per true_false usa options ["Vero","Falso"] e correctIndexes con un solo indice [0] o [1]
- correctIndexes è sempre un array con ESATTAMENTE un indice 0-based
- Distribuisci la posizione della risposta corretta (non mettere sempre l'indice 0)
- topicTitle deve essere un argomento reale estratto dal materiale
- Non inventare contenuti assenti dal materiale; resta fedele al testo/figure
- Se ci sono più file, integra i contenuti in un unico ripasso coerente
- MATEMATICA IN LATEX: ogni formula in prompt, options, hint ed explanation deve usare LaTeX tra $...$ (inline) o $$...$$ (display). Esempi: $|x|\\ge 0$, $\\mathbb{R}$, $\\forall\\varepsilon>0$, $$\\lim_{x\\to 0}\\frac{\\sin x}{x}=1$$. Non usare solo Unicode grezzo per le formule.

Rispondi SOLO con JSON valido in questo schema:
{
  "subjectTitle": "string",
  "topics": [{ "id": "slug", "title": "Titolo" }],
  "questions": [
    {
      "type": "multiple_choice",
      "prompt": "...",
      "options": ["A","B","C","D"],
      "correctIndexes": [2],
      "correctText": "",
      "hint": "Richiede continuità sull'intervallo chiuso e derivabilità all'interno.",
      "explanation": "...",
      "topicId": "slug",
      "topicTitle": "Titolo"
    }
  ]
}`;
}

export async function generateQuizFromFileIds(input: {
  fileIds: string[];
  fileNames: string[];
  mode: QuizMode;
  questionCount?: number;
  focusTopics?: string[];
}): Promise<QuizSession> {
  if (input.fileIds.length === 0) {
    throw new Error("Nessun file DeepSeek da analizzare.");
  }

  const key = getApiKey();
  const questionCount = clampRipassoQuestionCount(
    input.questionCount ?? RIPASSO_DEFAULT_QUESTION_COUNT,
  );
  const mode: QuizMode =
    input.focusTopics && input.focusTopics.length > 0 ? "lacune" : input.mode;

  const prompt = buildPrompt({
    mode,
    questionCount,
    focusTopics: input.focusTopics,
    fileNames: input.fileNames.length > 0 ? input.fileNames : ["materiale"],
  });

  const fileBlocks = input.fileIds.map((fileId) => ({
    type: "file" as const,
    file_id: fileId,
  }));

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
          content: [...fileBlocks, { type: "text", text: prompt }],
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
  const label =
    input.fileNames.length <= 1
      ? input.fileNames[0] ?? "materiale"
      : `${input.fileNames.length} file`;

  return {
    id: uid("session"),
    createdAt: new Date().toISOString(),
    mode,
    deepseekFileIds: input.fileIds,
    uploadedFileName: label,
    uploadedFileNames: input.fileNames,
    subjectTitle: parsed.subjectTitle,
    topicIds: parsed.topics.map((t) => t.id),
    topics: parsed.topics,
    questions: parsed.questions.slice(0, questionCount),
    answers: [],
  };
}

/** @deprecated use generateQuizFromFileIds */
export async function generateQuizFromFileId(input: {
  fileId: string;
  fileName: string;
  mode: QuizMode;
  questionCount?: number;
  focusTopics?: string[];
}): Promise<QuizSession> {
  return generateQuizFromFileIds({
    fileIds: [input.fileId],
    fileNames: [input.fileName],
    mode: input.mode,
    questionCount: input.questionCount,
    focusTopics: input.focusTopics,
  });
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
