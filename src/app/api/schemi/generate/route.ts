import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
  putR2Object,
} from "@/lib/eserciziari/r2";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserById } from "@/lib/platform/users";
import { extractFormulaBriefWithDeepSeek } from "@/lib/schemi/extract-brief";
import {
  SCHEMI_DOCS_PREFIX,
  SCHEMI_MAX_FILES,
  SCHEMI_R2_PREFIX,
  schemiLifetimeLimit,
} from "@/lib/schemi/limits";
import { generateFormularioWithOpenAI } from "@/lib/schemi/openai";
import { countSchemaDocuments, saveSchemaDocument } from "@/lib/schemi/store";
import type {
  SchemaConfig,
  SchemaDepth,
  SchemaDocType,
  SchemaPageFormat,
} from "@/lib/schemi/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function parseConfig(raw: unknown): SchemaConfig {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const docTypeRaw = String(o.docType ?? "formulario");
  const docType: SchemaDocType =
    docTypeRaw === "schema" ||
    docTypeRaw === "riassunto" ||
    docTypeRaw === "completo"
      ? docTypeRaw
      : "formulario";
  const depthRaw = String(o.depth ?? "equilibrato");
  const depth: SchemaDepth =
    depthRaw === "compatto" || depthRaw === "dettagliato"
      ? depthRaw
      : "equilibrato";
  const formatRaw = String(o.pageFormat ?? "a4-portrait");
  const pageFormat: SchemaPageFormat =
    formatRaw === "a4-landscape" ? "a4-landscape" : "a4-portrait";
  const topics = Array.isArray(o.topics)
    ? o.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 20)
    : [];
  const manual = String(o.manualTopicsText ?? "")
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  for (const t of manual) {
    if (!topics.includes(t)) topics.push(t);
  }
  return {
    subject: String(o.subject ?? "").trim(),
    topics,
    docType,
    depth,
    pageFormat,
    includeDiagrams: Boolean(o.includeDiagrams),
    includeExamples: Boolean(o.includeExamples),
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
      if (!process.env.DEEPSEEK_API_KEY?.trim()) {
        await send({
          type: "error",
          error:
            "DEEPSEEK_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
        });
        return;
      }
      if (!process.env.OPENAI_API_KEY?.trim()) {
        await send({
          type: "error",
          error:
            "OPENAI_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
        });
        return;
      }

      const authSession = await auth();
      if (!authSession?.user?.id) {
        await send({
          type: "error",
          error: "Accedi con Google per generare schemi e formulari.",
        });
        return;
      }
      if (!isPlatformDbConfigured()) {
        await send({
          type: "error",
          error: "Database non configurato (DATABASE_URL).",
        });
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

      const used = await countSchemaDocuments(platformUser.id);
      const limit = schemiLifetimeLimit(platformUser.accessLevel);
      if (used >= limit) {
        const isStudent = platformUser.accessLevel === "student";
        await send({
          type: "error",
          error: isStudent
            ? `Hai raggiunto il limite di ${limit} formulari (lifetime). I documenti già creati restano scaricabili dall'Area Studente.`
            : `Hai raggiunto il limite demo di ${limit} formulari. Attiva l'accesso studente dalle lezioni ClaudioTutoring per ottenerne fino a ${schemiLifetimeLimit("student")}.`,
        });
        return;
      }

      const body = (await request.json()) as {
        config?: unknown;
        r2Keys?: { key: string; fileName: string; contentType?: string }[];
      };
      const config = parseConfig(body.config);
      const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];

      if (r2Items.length === 0 && !config.subject && config.topics.length === 0) {
        await send({
          type: "error",
          error: "Carica del materiale oppure indica materia e argomenti.",
        });
        return;
      }
      if (r2Items.length > SCHEMI_MAX_FILES) {
        await send({
          type: "error",
          error: `Massimo ${SCHEMI_MAX_FILES} file.`,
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
          const fileName = String(item.fileName ?? "materiale.pdf");
          if (!key.startsWith(SCHEMI_R2_PREFIX)) {
            await send({ type: "error", error: "Chiave R2 non valida." });
            return;
          }
          tempKeys.push(key);
          const { buffer, contentType } = await getR2ObjectBuffer(key);
          files.push({
            buffer,
            fileName,
            contentType:
              item.contentType || contentType || "application/pdf",
          });
        }
      }

      await send({
        type: "progress",
        message: "DeepSeek estrae il brief delle formule…",
      });
      const brief = await extractFormulaBriefWithDeepSeek({ config, files });
      console.info("[schemi/brief]", {
        title: brief.title,
        subject: brief.subject,
        sections: brief.sections.length,
        formulas: brief.sections.reduce((n, s) => n + s.formulas.length, 0),
        pageTarget: brief.pageTarget,
      });

      const result = await generateFormularioWithOpenAI({
        config,
        brief,
        onProgress: (message) => {
          void send({ type: "progress", message });
        },
      });

      console.info("[schemi/openai metrics]", result.metrics);

      await send({ type: "progress", message: "Salvataggio…" });

      let pdfKey: string | null = null;
      if (isR2Configured()) {
        pdfKey = `${SCHEMI_DOCS_PREFIX}${platformUser.id}/${crypto.randomUUID()}.pdf`;
        await putR2Object({
          key: pdfKey,
          body: result.pdf,
          contentType: "application/pdf",
        });
      }

      const documentId = await saveSchemaDocument({
        userId: platformUser.id,
        document: result.document,
        htmlKey: null,
        pdfKey,
        pageCount: result.pageCount,
      });

      if (tempKeys.length > 0) {
        await deleteR2Objects(tempKeys);
      }

      await send({
        type: "done",
        documentId,
        document: result.document,
        pageCount: result.pageCount,
        pdfAvailable: true,
        html: `<!DOCTYPE html><html><body style="font-family:system-ui;padding:2rem;text-align:center"><p>PDF pronto (${result.pageCount} pag.).</p></body></html>`,
        metrics: result.metrics,
        accessLevel: platformUser.accessLevel,
      });
    } catch (err) {
      if (tempKeys.length > 0) await deleteR2Objects(tempKeys);
      const message =
        err instanceof Error ? err.message : "Errore durante la generazione.";
      console.error("[schemi/generate]", message);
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
