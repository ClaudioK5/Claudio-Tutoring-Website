import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getR2ObjectBuffer, isR2Configured } from "@/lib/eserciziari/r2";
import { getEserciziarioAiDocumentForUser } from "@/lib/eserciziari-ai/store";

export const runtime = "nodejs";
export const maxDuration = 60;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Non autenticato.", 401);

    const { id } = await ctx.params;
    const found = await getEserciziarioAiDocumentForUser(session.user.id, id);
    if (!found) return jsonError("Documento non trovato.", 404);

    const url = new URL(request.url);
    const format = url.searchParams.get("format") || "json";

    if (format === "pdf") {
      const filename = `${found.row.title.replace(/[^\w\- ]+/g, "").slice(0, 80) || "eserciziario"}.pdf`;
      const inline = url.searchParams.get("inline") === "1";
      if (!found.row.pdfKey || !isR2Configured()) {
        return jsonError("PDF non disponibile.", 404);
      }
      try {
        const { buffer } = await getR2ObjectBuffer(found.row.pdfKey);
        return new NextResponse(new Uint8Array(buffer), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
            "Cache-Control": "private, no-store",
          },
        });
      } catch (err) {
        console.error("[eserciziari-ai/documents pdf]", err);
        return jsonError("Impossibile leggere il PDF salvato.", 503);
      }
    }

    return NextResponse.json({
      id: found.row.id,
      title: found.row.title,
      subject: found.row.subject,
      topic: found.row.topic,
      difficulty: found.row.difficulty,
      exerciseCount: found.row.exerciseCount,
      pageCount: found.row.pageCount,
      createdAt: found.row.createdAt,
      meta: found.meta,
      pdfAvailable: Boolean(found.row.pdfKey),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore.";
    return jsonError(message, 500);
  }
}
