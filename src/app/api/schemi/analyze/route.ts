import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getR2ObjectBuffer,
  isR2Configured,
} from "@/lib/eserciziari/r2";
import { analyzeTopicsWithDeepSeek } from "@/lib/schemi/extract-brief";
import { SCHEMI_MAX_FILES, SCHEMI_R2_PREFIX } from "@/lib/schemi/limits";

export const runtime = "nodejs";
export const maxDuration = 120;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    if (!process.env.DEEPSEEK_API_KEY?.trim()) {
      return jsonError("Servizio di analisi non disponibile.", 503);
    }

    const session = await auth();
    if (!session?.user?.id) {
      return jsonError("Non autenticato.", 401);
    }

    const body = (await request.json()) as {
      r2Keys?: { key: string; fileName: string; contentType?: string }[];
    };
    const r2Items = Array.isArray(body.r2Keys) ? body.r2Keys : [];
    if (r2Items.length === 0) {
      return NextResponse.json({ subject: "", topics: [] });
    }
    if (r2Items.length > SCHEMI_MAX_FILES) {
      return jsonError(`Massimo ${SCHEMI_MAX_FILES} file.`, 400);
    }
    if (!isR2Configured()) return jsonError("R2 non configurato.", 503);

    const files: { buffer: Buffer; fileName: string; contentType: string }[] =
      [];
    for (const item of r2Items) {
      const key = String(item.key ?? "");
      if (!key.startsWith(SCHEMI_R2_PREFIX)) {
        return jsonError("Chiave R2 non valida.", 400);
      }
      const { buffer, contentType } = await getR2ObjectBuffer(key);
      files.push({
        buffer,
        fileName: String(item.fileName ?? "materiale.pdf"),
        contentType: item.contentType || contentType || "application/pdf",
      });
    }

    const result = await analyzeTopicsWithDeepSeek({ files });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analisi non riuscita.";
    console.error("[schemi/analyze]", message);
    return jsonError(message, 500);
  }
}
