import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
} from "@/lib/eserciziari/r2";
import {
  analyzeMaterialTopics,
  classifyUpload,
  uploadToDeepSeek,
} from "@/lib/schemi/deepseek";
import { SCHEMI_MAX_FILES, SCHEMI_R2_PREFIX } from "@/lib/schemi/limits";

export const runtime = "nodejs";
export const maxDuration = 300;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const uploadedKeys: string[] = [];
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return jsonError("Accedi con Google per analizzare il materiale.", 401);
    }
    if (!process.env.DEEPSEEK_API_KEY?.trim()) {
      return jsonError("DEEPSEEK_API_KEY non configurata.", 503);
    }
    if (!isR2Configured()) return jsonError("R2 non configurato.", 503);

    const body = (await request.json()) as {
      r2Keys?: { key: string; fileName: string; contentType?: string }[];
    };
    const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];
    if (r2Items.length === 0) return jsonError("Nessun file da analizzare.", 400);
    if (r2Items.length > SCHEMI_MAX_FILES) {
      return jsonError(`Massimo ${SCHEMI_MAX_FILES} file.`, 400);
    }

    const fileIds: string[] = [];
    const fileNames: string[] = [];

    for (const item of r2Items) {
      const key = String(item.key ?? "");
      const fileName = String(item.fileName ?? "materiale");
      if (!key.startsWith(SCHEMI_R2_PREFIX)) {
        return jsonError("Chiave R2 non valida.", 400);
      }
      uploadedKeys.push(key);
      const { buffer, contentType } = await getR2ObjectBuffer(key);
      const type = item.contentType || contentType || "application/octet-stream";
      const { purpose } = classifyUpload({
        name: fileName,
        type,
        size: buffer.byteLength,
      });
      const blob = new Blob([new Uint8Array(buffer)], { type });
      fileIds.push(await uploadToDeepSeek(blob, fileName, purpose));
      fileNames.push(fileName);
    }

    const result = await analyzeMaterialTopics({ fileIds, fileNames });
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Analisi non riuscita.";
    console.error("[schemi/analyze]", message);
    return jsonError(message, 500);
  } finally {
    // Keep staged files for subsequent generate — do not delete here.
    void uploadedKeys;
  }
}
