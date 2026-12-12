import { NextResponse } from "next/server";
import { isR2Configured, putR2Object } from "@/lib/eserciziari/r2";
import {
  SCHEMI_MAX_FILE_BYTES,
  SCHEMI_MAX_FILES,
  SCHEMI_R2_PREFIX,
  isAllowedSchemiFile,
} from "@/lib/schemi/limits";

export const runtime = "nodejs";
export const maxDuration = 300;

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
  if (lower.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return jsonError("R2 non configurato sul server.", 503);
    }

    const form = await request.formData();
    const files = form.getAll("files").filter((e): e is File => e instanceof File);

    if (files.length === 0) return jsonError("Seleziona almeno un file.", 400);
    if (files.length > SCHEMI_MAX_FILES) {
      return jsonError(`Massimo ${SCHEMI_MAX_FILES} file per sessione.`, 400);
    }

    const batchId = crypto.randomUUID();
    const staged: { key: string; fileName: string; contentType: string }[] = [];

    for (const file of files) {
      const fileName = file.name || "file";
      if (!isAllowedSchemiFile(fileName, file.type)) {
        return jsonError(`Formato non supportato: ${fileName}`, 400);
      }
      if (file.size <= 0) return jsonError(`File vuoto: ${fileName}`, 400);
      if (file.size > SCHEMI_MAX_FILE_BYTES) {
        return jsonError(`«${fileName}» supera i 100 MB.`, 400);
      }

      const contentType = guessContentType(fileName, file.type);
      const key = `${SCHEMI_R2_PREFIX}${batchId}/${crypto.randomUUID()}-${safeFileName(fileName)}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await putR2Object({ key, body: buffer, contentType });
      staged.push({ key, fileName, contentType });
    }

    return NextResponse.json({ files: staged, batchId });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upload non riuscito.";
    console.error("[schemi/stage]", message);
    return jsonError(message, 500);
  }
}
