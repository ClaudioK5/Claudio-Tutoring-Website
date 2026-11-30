import { NextResponse } from "next/server";
import { createR2UploadUrl, isR2Configured } from "@/lib/eserciziari/r2";
import {
  RIPASSO_MAX_FILE_BYTES,
  RIPASSO_MAX_FILES,
  RIPASSO_R2_PREFIX,
  isAllowedRipassoFile,
} from "@/lib/ripasso/limits";

export const runtime = "nodejs";

type PresignRequestFile = {
  name?: string;
  type?: string;
  size?: number;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function safeFileName(name: string): string {
  return name.replace(/[^\w.\- ()àèéìòùÀÈÉÌÒÙ]+/gi, "_").slice(0, 120) || "file";
}

function guessContentType(name: string, type: string): string {
  if (type && type !== "application/octet-stream") return type;
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".md")) return "text/markdown";
  return "application/octet-stream";
}

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return jsonError(
        "R2 non configurato. Imposta le variabili Cloudflare R2 su Vercel.",
        503,
      );
    }

    const body = (await request.json()) as { files?: PresignRequestFile[] };
    const files = Array.isArray(body.files) ? body.files : [];

    if (files.length === 0) {
      return jsonError("Seleziona almeno un file.", 400);
    }
    if (files.length > RIPASSO_MAX_FILES) {
      return jsonError(`Massimo ${RIPASSO_MAX_FILES} file per sessione.`, 400);
    }

    const batchId = crypto.randomUUID();
    const uploads = [];

    for (const file of files) {
      const name = String(file.name ?? "file");
      const type = String(file.type ?? "");
      const size = Number(file.size ?? 0);

      if (!isAllowedRipassoFile(name, type)) {
        return jsonError(`Formato non supportato: ${name}`, 400);
      }
      if (!Number.isFinite(size) || size <= 0) {
        return jsonError(`File vuoto: ${name}`, 400);
      }
      if (size > RIPASSO_MAX_FILE_BYTES) {
        return jsonError(`«${name}» supera i 100 MB.`, 400);
      }

      const contentType = guessContentType(name, type);
      const key = `${RIPASSO_R2_PREFIX}${batchId}/${crypto.randomUUID()}-${safeFileName(name)}`;
      const uploadUrl = await createR2UploadUrl(key, contentType, 900);

      uploads.push({
        key,
        uploadUrl,
        fileName: name,
        contentType,
      });
    }

    return NextResponse.json({ uploads, batchId });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Impossibile preparare l'upload.";
    console.error("[ripasso/presign]", message);
    return jsonError(message, 500);
  }
}
