import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
} from "@/lib/eserciziari/r2";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import {
  consumeQuizCredit,
  getPlatformUserById,
  saveQuizGeneration,
} from "@/lib/platform/users";
import {
  classifyUpload,
  generateQuizFromFileIds,
  uploadToDeepSeek,
} from "@/lib/ripasso/deepseek";
import {
  clampRipassoQuestionCount,
  RIPASSO_DEFAULT_QUESTION_COUNT,
  RIPASSO_MAX_FILES,
  RIPASSO_R2_PREFIX,
} from "@/lib/ripasso/limits";
import type { QuizMode } from "@/lib/ripasso/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

type GenerateBody = {
  mode?: string;
  questionCount?: number;
  focusTopics?: string[];
  /** R2 keys already uploaded by the browser */
  r2Keys?: { key: string; fileName: string; contentType?: string }[];
  /** Reuse DeepSeek file ids (lacune) */
  deepseekFileIds?: string[];
  fileNames?: string[];
};

export async function POST(request: Request) {
  const r2KeysToCleanup: string[] = [];

  try {
    if (!process.env.DEEPSEEK_API_KEY?.trim()) {
      return jsonError(
        "DEEPSEEK_API_KEY non configurata sul server. Aggiungila su Vercel / .env.local.",
        503,
      );
    }

    const authSession = await auth();
    if (!authSession?.user?.id) {
      return jsonError(
        "Accedi con Google per generare un quiz. Vai in Area Studente o Accedi.",
        401,
      );
    }
    if (!isPlatformDbConfigured()) {
      return jsonError("Database non configurato (DATABASE_URL).", 503);
    }

    const platformUser = await getPlatformUserById(authSession.user.id);
    if (!platformUser) {
      return jsonError("Profilo non trovato. Esci e accedi di nuovo con Google.", 401);
    }

    const isStudent = platformUser.accessLevel === "student";
    const hasCredits =
      isStudent ||
      platformUser.freeQuizCredits > 0 ||
      platformUser.paidQuizCredits > 0;
    if (!hasCredits) {
      return jsonError(
        "Hai esaurito i crediti Quiz AI. Acquista un pacchetto o attiva l'accesso studente.",
        402,
      );
    }

    const body = (await request.json()) as GenerateBody;
    const modeRaw = String(body.mode ?? "completo");
    const mode: QuizMode =
      modeRaw === "lacune" || modeRaw === "argomento" ? modeRaw : "completo";
    const questionCount = clampRipassoQuestionCount(
      body.questionCount ?? RIPASSO_DEFAULT_QUESTION_COUNT,
    );
    const focusTopics = Array.isArray(body.focusTopics)
      ? body.focusTopics.map((t) => String(t).trim()).filter(Boolean)
      : [];

    let deepseekFileIds = Array.isArray(body.deepseekFileIds)
      ? body.deepseekFileIds.map((id) => String(id).trim()).filter(Boolean)
      : [];
    let fileNames = Array.isArray(body.fileNames)
      ? body.fileNames.map((n) => String(n))
      : [];

    const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];

    if (deepseekFileIds.length === 0) {
      if (r2Items.length === 0) {
        return jsonError("Carica almeno un file del materiale.", 400);
      }
      if (r2Items.length > RIPASSO_MAX_FILES) {
        return jsonError(`Massimo ${RIPASSO_MAX_FILES} file per sessione.`, 400);
      }
      if (!isR2Configured()) {
        return jsonError("R2 non configurato sul server.", 503);
      }

      for (const item of r2Items) {
        const key = String(item.key ?? "");
        const fileName = String(item.fileName ?? "materiale");
        if (!key.startsWith(RIPASSO_R2_PREFIX)) {
          return jsonError("Chiave R2 non valida.", 400);
        }
        r2KeysToCleanup.push(key);

        const { buffer, contentType } = await getR2ObjectBuffer(key);
        const type = item.contentType || contentType || "application/octet-stream";
        const { purpose } = classifyUpload({
          name: fileName,
          type,
          size: buffer.byteLength,
        });

        const blob = new Blob([new Uint8Array(buffer)], { type });
        const fileId = await uploadToDeepSeek(blob, fileName, purpose);
        deepseekFileIds.push(fileId);
        fileNames.push(fileName);
      }
    }

    if (deepseekFileIds.length === 0) {
      return jsonError("Nessun materiale da analizzare.", 400);
    }

    const session = await generateQuizFromFileIds({
      fileIds: deepseekFileIds,
      fileNames: fileNames.length > 0 ? fileNames : ["materiale"],
      mode,
      questionCount,
      focusTopics: focusTopics.length > 0 ? focusTopics : undefined,
    });

    // Charge only after a successful generation (students: no charge).
    if (!isStudent) {
      const charged = await consumeQuizCredit(platformUser.id);
      if (!charged) {
        return jsonError(
          "Crediti insufficienti al momento della generazione. Ricarica e riprova.",
          402,
        );
      }
    }

    try {
      await saveQuizGeneration({
        userId: platformUser.id,
        subjectTitle: session.subjectTitle,
        mode: session.mode,
        questionCount: session.questions.length,
        summary: {
          topicIds: session.topicIds,
          uploadedFileNames: session.uploadedFileNames,
        },
      });
    } catch (err) {
      console.error("[ripasso/generate] history save failed", err);
    }

    if (r2KeysToCleanup.length > 0) {
      await deleteR2Objects(r2KeysToCleanup);
    }

    return NextResponse.json({
      session,
      accessLevel: platformUser.accessLevel,
      creditsRemaining: isStudent
        ? null
        : {
            free: Math.max(
              0,
              platformUser.freeQuizCredits - (platformUser.freeQuizCredits > 0 ? 1 : 0),
            ),
            paid:
              platformUser.freeQuizCredits > 0
                ? platformUser.paidQuizCredits
                : Math.max(0, platformUser.paidQuizCredits - 1),
          },
    });
  } catch (err) {
    if (r2KeysToCleanup.length > 0) {
      await deleteR2Objects(r2KeysToCleanup);
    }
    const message =
      err instanceof Error ? err.message : "Errore imprevisto durante la generazione.";
    console.error("[ripasso/generate]", message);
    return jsonError(message, 500);
  }
}
