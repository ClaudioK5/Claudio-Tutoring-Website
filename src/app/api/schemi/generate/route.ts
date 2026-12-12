import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
  putR2Object,
} from "@/lib/eserciziari/r2";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserById } from "@/lib/platform/users";
import {
  classifyUpload,
  generateSchemaDocument,
  uploadToDeepSeek,
} from "@/lib/schemi/deepseek";
import {
  estimatePageCount,
  renderSchemaDocumentHtml,
} from "@/lib/schemi/html-template";
import {
  SCHEMI_DOCS_PREFIX,
  SCHEMI_FREE_STANDARD_LIMIT,
  SCHEMI_MAX_FILES,
  SCHEMI_R2_PREFIX,
} from "@/lib/schemi/limits";
import { countSchemaDocuments, saveSchemaDocument } from "@/lib/schemi/store";
import type { SchemaConfig, SchemaDepth, SchemaDocType, SchemaPageFormat } from "@/lib/schemi/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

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

  try {
    if (!process.env.DEEPSEEK_API_KEY?.trim()) {
      return jsonError("DEEPSEEK_API_KEY non configurata.", 503);
    }

    const authSession = await auth();
    if (!authSession?.user?.id) {
      return jsonError(
        "Accedi con Google per generare schemi e formulari.",
        401,
      );
    }
    if (!isPlatformDbConfigured()) {
      return jsonError("Database non configurato (DATABASE_URL).", 503);
    }

    const platformUser = await getPlatformUserById(authSession.user.id);
    if (!platformUser) {
      return jsonError("Profilo non trovato. Accedi di nuovo con Google.", 401);
    }

    const isStudent = platformUser.accessLevel === "student";
    if (!isStudent) {
      const used = await countSchemaDocuments(platformUser.id);
      if (used >= SCHEMI_FREE_STANDARD_LIMIT) {
        return jsonError(
          "Hai raggiunto il limite demo. Attiva l'accesso studente dalle lezioni ClaudioTutoring per continuare.",
          402,
        );
      }
    }

    const body = (await request.json()) as {
      config?: unknown;
      r2Keys?: { key: string; fileName: string; contentType?: string }[];
    };
    const config = parseConfig(body.config);
    const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];

    if (r2Items.length === 0 && !config.subject && config.topics.length === 0) {
      return jsonError(
        "Carica del materiale oppure indica materia e argomenti.",
        400,
      );
    }
    if (r2Items.length > SCHEMI_MAX_FILES) {
      return jsonError(`Massimo ${SCHEMI_MAX_FILES} file.`, 400);
    }

    const fileNames: string[] = [];
    let fileIds: string[] = [];

    if (r2Items.length > 0) {
      if (!isR2Configured()) return jsonError("R2 non configurato.", 503);

      // Validate keys first, then upload to DeepSeek in parallel.
      const prepared: {
        key: string;
        fileName: string;
        type: string;
        buffer: Buffer;
      }[] = [];

      for (const item of r2Items) {
        const key = String(item.key ?? "");
        const fileName = String(item.fileName ?? "materiale");
        if (!key.startsWith(SCHEMI_R2_PREFIX)) {
          return jsonError("Chiave R2 non valida.", 400);
        }
        tempKeys.push(key);
        const { buffer, contentType } = await getR2ObjectBuffer(key);
        const type = item.contentType || contentType || "application/octet-stream";
        prepared.push({ key, fileName, type, buffer });
        fileNames.push(fileName);
      }

      fileIds = await Promise.all(
        prepared.map(async (item) => {
          const { purpose } = classifyUpload({
            name: item.fileName,
            type: item.type,
            size: item.buffer.byteLength,
          });
          const blob = new Blob([new Uint8Array(item.buffer)], {
            type: item.type,
          });
          return uploadToDeepSeek(blob, item.fileName, purpose);
        }),
      );
    }

    const document = await generateSchemaDocument({
      config,
      fileIds,
      fileNames,
    });

    const html = renderSchemaDocumentHtml(document);
    const pageCount = estimatePageCount(document);

    // Persist HTML + JSON quickly. PDF is generated on the client for reliability.
    let htmlKey: string | null = null;
    if (isR2Configured()) {
      htmlKey = `${SCHEMI_DOCS_PREFIX}${platformUser.id}/${crypto.randomUUID()}.html`;
      await putR2Object({
        key: htmlKey,
        body: Buffer.from(html, "utf8"),
        contentType: "text/html; charset=utf-8",
      });
    }

    const documentId = await saveSchemaDocument({
      userId: platformUser.id,
      document,
      htmlKey,
      pdfKey: null,
      pageCount,
    });

    if (tempKeys.length > 0) {
      await deleteR2Objects(tempKeys);
    }

    return NextResponse.json({
      documentId,
      document,
      html,
      pageCount,
      pdfAvailable: true,
      accessLevel: platformUser.accessLevel,
    });
  } catch (err) {
    if (tempKeys.length > 0) await deleteR2Objects(tempKeys);
    const message =
      err instanceof Error ? err.message : "Errore durante la generazione.";
    console.error("[schemi/generate]", message);
    return jsonError(message, 500);
  }
}
