import { NextResponse } from "next/server";
import {
  classifyUpload,
  generateQuizFromFileId,
  uploadToDeepSeek,
} from "@/lib/ripasso/deepseek";
import type { QuizMode } from "@/lib/ripasso/types";

export const runtime = "nodejs";
export const maxDuration = 120;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    if (!process.env.DEEPSEEK_API_KEY?.trim()) {
      return jsonError(
        "DEEPSEEK_API_KEY non configurata sul server. Aggiungila su Vercel / .env.local.",
        503,
      );
    }

    const form = await request.formData();
    const modeRaw = String(form.get("mode") ?? "completo");
    const mode: QuizMode =
      modeRaw === "lacune" || modeRaw === "argomento" ? modeRaw : "completo";
    const questionCount = Number(form.get("questionCount") ?? 8);
    const focusTopicsRaw = String(form.get("focusTopics") ?? "");
    const focusTopics = focusTopicsRaw
      .split("|")
      .map((t) => t.trim())
      .filter(Boolean);

    const existingFileId = String(form.get("fileId") ?? "").trim();
    const existingFileName = String(form.get("fileName") ?? "").trim();

    let fileId = existingFileId;
    let fileName = existingFileName || "materiale";

    if (!fileId) {
      const file = form.get("file");
      if (!(file instanceof File)) {
        return jsonError("Carica un PDF o un'immagine del materiale.", 400);
      }

      fileName = file.name || "materiale";
      const { purpose } = classifyUpload({
        name: fileName,
        type: file.type,
        size: file.size,
      });

      fileId = await uploadToDeepSeek(file, fileName, purpose);
    }

    const session = await generateQuizFromFileId({
      fileId,
      fileName,
      mode,
      questionCount: Number.isFinite(questionCount) ? questionCount : 8,
      focusTopics: focusTopics.length > 0 ? focusTopics : undefined,
    });

    return NextResponse.json({ session });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Errore imprevisto durante la generazione.";
    console.error("[ripasso/generate]", message);
    return jsonError(message, 500);
  }
}
