import { RIPASSO_MAX_QUESTION_COUNT } from "./limits";
import type { QuestionType, QuizQuestion } from "./types";

const QUESTION_TYPES: QuestionType[] = [
  "multiple_choice",
  "true_false",
  "definition",
  "theorem",
  "formula",
  "conceptual",
  "short_numeric",
];

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v.trim() : fallback;
}

function asNumberArray(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === "number" ? x : Number(x)))
    .filter((n) => Number.isFinite(n) && n >= 0)
    .map((n) => Math.floor(n));
}

function normalizeType(raw: unknown): QuestionType {
  const t = asString(raw).toLowerCase().replace(/[\s-]+/g, "_");
  if (QUESTION_TYPES.includes(t as QuestionType)) return t as QuestionType;
  if (t.includes("true") || t.includes("falso") || t === "vf") return "true_false";
  // Legacy / rejected: multiple_correct → single choice
  if (t.includes("multi") && t.includes("correct")) return "multiple_choice";
  if (t.includes("defin")) return "definition";
  if (t.includes("teorem") || t.includes("theorem")) return "theorem";
  if (t.includes("formula")) return "formula";
  if (t.includes("numeric") || t.includes("calcol") || t.includes("short"))
    return "short_numeric";
  if (t.includes("concept")) return "conceptual";
  return "multiple_choice";
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "argomento"
  );
}

/** Fisher–Yates shuffle of options; remaps the single correct index. */
export function shuffleQuestionOptions(question: QuizQuestion): QuizQuestion {
  if (!question.options || question.options.length < 2) return question;

  const options = [...question.options];
  const correctText =
    question.correctIndexes.length > 0
      ? options[question.correctIndexes[0]!]
      : undefined;

  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = options[i]!;
    options[i] = options[j]!;
    options[j] = tmp;
  }

  if (correctText == null) {
    return { ...question, options, correctIndexes: [] };
  }

  const nextIndex = options.findIndex((o) => o === correctText);
  return {
    ...question,
    options,
    correctIndexes: nextIndex >= 0 ? [nextIndex] : [0],
  };
}

export type ParsedGeneratePayload = {
  subjectTitle: string;
  topics: { id: string; title: string }[];
  questions: QuizQuestion[];
};

/**
 * Valida e normalizza il JSON prodotto dal modello.
 */
export function parseGeneratedQuiz(raw: unknown): ParsedGeneratePayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("Risposta AI non valida: oggetto mancante.");
  }

  const data = raw as Record<string, unknown>;
  const subjectTitle =
    asString(data.subjectTitle) ||
    asString(data.subject) ||
    asString(data.materia) ||
    "Materiale caricato";

  const topicListRaw = Array.isArray(data.topics) ? data.topics : [];
  const topicMap = new Map<string, string>();

  for (const item of topicListRaw) {
    if (typeof item === "string" && item.trim()) {
      const title = item.trim();
      topicMap.set(slugify(title), title);
      continue;
    }
    if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const title = asString(obj.title) || asString(obj.name);
      if (!title) continue;
      const id = asString(obj.id) || slugify(title);
      topicMap.set(id, title);
    }
  }

  const questionsRaw = Array.isArray(data.questions) ? data.questions : [];
  if (questionsRaw.length === 0) {
    throw new Error("Il modello non ha generato domande. Riprova con un altro file.");
  }

  const questions: QuizQuestion[] = [];

  for (const [index, item] of questionsRaw.entries()) {
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    const type = normalizeType(q.type);
    const prompt = asString(q.prompt) || asString(q.question) || asString(q.text);
    if (!prompt) continue;

    const topicTitle =
      asString(q.topicTitle) ||
      asString(q.topic) ||
      asString(q.argomento) ||
      "Generale";
    const topicId = asString(q.topicId) || slugify(topicTitle);
    if (!topicMap.has(topicId)) topicMap.set(topicId, topicTitle);

    let options = Array.isArray(q.options)
      ? q.options.map((o) => asString(o)).filter(Boolean)
      : [];

    if (type === "true_false") {
      options = ["Vero", "Falso"];
    }

    let correctIndexes = asNumberArray(q.correctIndexes);
    if (correctIndexes.length === 0 && typeof q.correctIndex === "number") {
      correctIndexes = [Math.floor(q.correctIndex)];
    }
    if (
      correctIndexes.length === 0 &&
      typeof q.correct === "string" &&
      options.length > 0
    ) {
      const idx = options.findIndex(
        (o) => o.toLowerCase() === asString(q.correct).toLowerCase(),
      );
      if (idx >= 0) correctIndexes = [idx];
    }

    // Always a single correct choice for option-based questions.
    if (correctIndexes.length > 1) {
      correctIndexes = [correctIndexes[0]!];
    }

    const correctText = asString(q.correctText) || undefined;
    const explanation =
      asString(q.explanation) ||
      asString(q.spiegazione) ||
      "Consulta il materiale caricato per approfondire questo punto.";
    const hint =
      asString(q.hint) ||
      asString(q.suggerimento) ||
      "Pensa alle ipotesi del teorema o alle condizioni della definizione, non al risultato finale.";

    if (type === "short_numeric") {
      if (!correctText && correctIndexes.length === 0) continue;
      questions.push({
        id: uid("q"),
        type,
        prompt,
        options: undefined,
        correctIndexes: [],
        correctText: correctText || String(correctIndexes[0] ?? ""),
        hint,
        explanation,
        topicId,
        topicTitle: topicMap.get(topicId) ?? topicTitle,
        subjectId: "upload",
      });
      continue;
    }

    if (options.length < 2) continue;
    if (correctIndexes.length === 0) continue;

    const maxIdx = options.length - 1;
    correctIndexes = correctIndexes.filter((i) => i <= maxIdx);
    if (correctIndexes.length === 0) continue;
    correctIndexes = [correctIndexes[0]!];

    const shuffled = shuffleQuestionOptions({
      id: uid("q"),
      type,
      prompt,
      options,
      correctIndexes,
      hint,
      explanation,
      topicId,
      topicTitle: topicMap.get(topicId) ?? topicTitle,
      subjectId: "upload",
    });
    questions.push(shuffled);

    if (questions.length >= RIPASSO_MAX_QUESTION_COUNT) break;
    void index;
  }

  if (questions.length < 3) {
    throw new Error(
      "Troppe poche domande valide generate dal materiale. Prova con un PDF più completo.",
    );
  }

  const topics = [...topicMap.entries()].map(([id, title]) => ({ id, title }));

  return { subjectTitle, topics, questions };
}

/** Estrae JSON da una risposta modello (anche se wrappata in markdown). */
export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // continue
  }

  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) {
    try {
      return JSON.parse(fence[1].trim());
    } catch {
      // continue
    }
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1));
  }

  throw new Error("Impossibile leggere il JSON generato dal modello.");
}
