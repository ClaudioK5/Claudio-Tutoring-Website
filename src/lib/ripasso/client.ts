import type { QuizMode, QuizSession } from "./types";

export type GenerateInput = {
  file?: File | null;
  fileId?: string | null;
  fileName?: string | null;
  mode?: QuizMode;
  questionCount?: number;
  focusTopics?: string[];
};

export async function requestQuizGeneration(
  input: GenerateInput,
): Promise<QuizSession> {
  const form = new FormData();
  form.set("mode", input.mode ?? "completo");
  form.set("questionCount", String(input.questionCount ?? 8));

  if (input.focusTopics?.length) {
    form.set("focusTopics", input.focusTopics.join("|"));
  }

  if (input.fileId) {
    form.set("fileId", input.fileId);
    form.set("fileName", input.fileName ?? "materiale");
  } else if (input.file) {
    form.set("file", input.file);
  } else {
    throw new Error("Nessun materiale da analizzare.");
  }

  const res = await fetch("/api/ripasso/generate", {
    method: "POST",
    body: form,
  });

  const data = (await res.json().catch(() => ({}))) as {
    session?: QuizSession;
    error?: string;
  };

  if (!res.ok || !data.session) {
    throw new Error(data.error || "Generazione quiz non riuscita.");
  }

  return data.session;
}
