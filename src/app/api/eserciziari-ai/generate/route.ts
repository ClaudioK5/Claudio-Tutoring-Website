import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
  putR2Object,
} from "@/lib/eserciziari/r2";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserById } from "@/lib/platform/users";
import { assertCanGenerate } from "@/lib/eserciziari-ai/credits";
import { extractExerciseBriefWithDeepSeek } from "@/lib/eserciziari-ai/extract-brief";
import {
  EX_AI_DOCS_PREFIX,
  EX_AI_MAX_FILES,
  EX_AI_PREVIEW_EXERCISES,
  EX_AI_R2_PREFIX,
} from "@/lib/eserciziari-ai/limits";
import { generateEserciziarioWithOpenAI } from "@/lib/eserciziari-ai/openai";
import { saveEserciziarioAiDocument } from "@/lib/eserciziari-ai/store";
import type {
  EserciziarioConfig,
  EserciziarioDifficulty,
  EserciziarioExerciseCount,
  EserciziarioSolutionMode,
} from "@/lib/eserciziari-ai/types";
import { ESERCIZIARIO_SUBJECTS } from "@/lib/eserciziari-ai/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function parseConfig(raw: unknown, isPreview: boolean): EserciziarioConfig {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const subjectRaw = String(o.subject ?? "").trim();
  const subject =
    ESERCIZIARIO_SUBJECTS.includes(subjectRaw as (typeof ESERCIZIARIO_SUBJECTS)[number])
      ? subjectRaw
      : subjectRaw || "Altro";
  const topic = String(o.topic ?? "").trim().slice(0, 120);
  const diffRaw = String(o.difficulty ?? "esame");
  const difficulty: EserciziarioDifficulty =
    diffRaw === "base" ||
    diffRaw === "difficile" ||
    diffRaw === "crescente" ||
    diffRaw === "esame"
      ? diffRaw
      : "esame";
  const countRaw = Number(o.exerciseCount ?? 10);
  let exerciseCount: EserciziarioExerciseCount =
    countRaw === 5 || countRaw === 15 ? countRaw : 10;
  if (isPreview) exerciseCount = EX_AI_PREVIEW_EXERCISES as EserciziarioExerciseCount;
  const solRaw = String(o.solutionMode ?? "dettagliate");
  const solutionMode: EserciziarioSolutionMode =
    solRaw === "risultati" ? "risultati" : "dettagliate";
  return {
    subject,
    topic,
    difficulty,
    exerciseCount,
    solutionMode,
    preview: isPreview,
  };
}

export async function POST(request: Request) {
  const tempKeys: string[] = [];
  const encoder = new TextEncoder();
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();

  const send = async (obj: Record<string, unknown>) => {
    await writer.write(encoder.encode(`${JSON.stringify(obj)}\n`));
  };

  const run = async () => {
    try {
      if (!process.env.OPENAI_API_KEY?.trim()) {
        await send({
          type: "error",
          error: "Servizio di generazione non configurato. Riprova più tardi.",
        });
        return;
      }

      const authSession = await auth();
      if (!authSession?.user?.id) {
        await send({
          type: "error",
          error: "Accedi con Google per generare il tuo eserciziario.",
        });
        return;
      }
      if (!isPlatformDbConfigured()) {
        await send({ type: "error", error: "Database non configurato." });
        return;
      }

      const platformUser = await getPlatformUserById(authSession.user.id);
      if (!platformUser) {
        await send({
          type: "error",
          error: "Profilo non trovato. Accedi di nuovo con Google.",
        });
        return;
      }

      const access = await assertCanGenerate(platformUser);
      if (!access.ok) {
        await send({ type: "error", error: access.error });
        return;
      }

      const body = (await request.json()) as {
        config?: unknown;
        r2Keys?: { key: string; fileName: string; contentType?: string }[];
      };
      const config = parseConfig(body.config, access.isPreview);
      const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];

      if (!config.topic.trim()) {
        await send({
          type: "error",
          error: "Indica un argomento specifico.",
        });
        return;
      }
      if (r2Items.length > EX_AI_MAX_FILES) {
        await send({
          type: "error",
          error: `Massimo ${EX_AI_MAX_FILES} file.`,
        });
        return;
      }

      await send({ type: "progress", message: "Preparazione materiale…" });

      const files: { buffer: Buffer; fileName: string; contentType: string }[] =
        [];
      if (r2Items.length > 0) {
        if (!isR2Configured()) {
          await send({ type: "error", error: "R2 non configurato." });
          return;
        }
        for (const item of r2Items) {
          const key = String(item.key ?? "");
          if (!key.startsWith(EX_AI_R2_PREFIX)) {
            await send({ type: "error", error: "Chiave R2 non valida." });
            return;
          }
          tempKeys.push(key);
          const { buffer, contentType } = await getR2ObjectBuffer(key);
          files.push({
            buffer,
            fileName: String(item.fileName ?? "materiale.pdf"),
            contentType: item.contentType || contentType || "application/pdf",
          });
        }
      }

      let brief = null;
      if (files.length > 0) {
        if (!process.env.DEEPSEEK_API_KEY?.trim()) {
          await send({
            type: "error",
            error:
              "Analisi del materiale non disponibile. Riprova senza file oppure più tardi.",
          });
          return;
        }
        await send({
          type: "progress",
          message: "Analisi del materiale…",
        });
        brief = await extractExerciseBriefWithDeepSeek({ config, files });
        console.info("[eserciziari-ai/brief]", {
          topics: brief.topics.length,
          patterns: brief.exercisePatterns.length,
        });
      }

      const result = await generateEserciziarioWithOpenAI({
        config,
        brief,
        onProgress: (message) => {
          void send({ type: "progress", message });
        },
      });

      console.info("[eserciziari-ai metrics]", result.metrics);
      await send({ type: "progress", message: "Salvataggio…" });

      let pdfKey: string | null = null;
      if (isR2Configured()) {
        pdfKey = `${EX_AI_DOCS_PREFIX}${platformUser.id}/${crypto.randomUUID()}.pdf`;
        await putR2Object({
          key: pdfKey,
          body: result.pdf,
          contentType: "application/pdf",
        });
      }

      const documentId = await saveEserciziarioAiDocument({
        userId: platformUser.id,
        meta: result.meta,
        pdfKey,
        pageCount: result.pageCount,
        isPreview: access.isPreview,
      });

      if (tempKeys.length > 0) await deleteR2Objects(tempKeys);

      await send({
        type: "done",
        documentId,
        meta: result.meta,
        pageCount: result.pageCount,
        pdfAvailable: Boolean(pdfKey),
        isPreview: access.isPreview,
        metrics: result.metrics,
      });
    } catch (err) {
      if (tempKeys.length > 0) await deleteR2Objects(tempKeys);
      const message =
        err instanceof Error ? err.message : "Errore durante la generazione.";
      console.error("[eserciziari-ai/generate]", message);
      await send({ type: "error", error: message });
    } finally {
      await writer.close().catch(() => undefined);
    }
  };

  void run();

  return new Response(stream.readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
