import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteR2Objects,
  getR2ObjectBuffer,
  isR2Configured,
  putR2Object,
} from "@/lib/eserciziari/r2";
import { SCHEMI_DOCS_PREFIX } from "@/lib/schemi/limits";
import { estimatePageCount, renderSchemaDocumentHtml } from "@/lib/schemi/html-template";
import {
  deleteSchemaDocument,
  getSchemaDocumentForUser,
  renameSchemaDocument,
  updateSchemaDocumentPdfKey,
} from "@/lib/schemi/store";
import { htmlToPdfBuffer } from "@/lib/schemi/pdf";

export const runtime = "nodejs";
export const maxDuration = 120;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Non autenticato.", 401);

    const { id } = await ctx.params;
    const found = await getSchemaDocumentForUser(session.user.id, id);
    if (!found) return jsonError("Documento non trovato.", 404);

    const url = new URL(request.url);
    const format = url.searchParams.get("format") || "json";

    if (format === "html") {
      let html = renderSchemaDocumentHtml(found.document);
      if (found.row.htmlKey && isR2Configured()) {
        try {
          const { buffer } = await getR2ObjectBuffer(found.row.htmlKey);
          html = buffer.toString("utf8");
        } catch {
          /* regenerate below */
        }
      }
      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      });
    }

    if (format === "pdf") {
      const filename = `${found.row.title.replace(/[^\w\- ]+/g, "").slice(0, 80) || "schema"}.pdf`;
      const force = url.searchParams.get("fresh") === "1";

      // Serve cached PDF when available (unless fresh=1).
      if (!force && found.row.pdfKey && isR2Configured()) {
        try {
          const { buffer } = await getR2ObjectBuffer(found.row.pdfKey);
          return new NextResponse(new Uint8Array(buffer), {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `attachment; filename="${filename}"`,
              "Cache-Control": "private, no-store",
            },
          });
        } catch {
          /* regenerate below */
        }
      }

      // Always render from current template so PDF matches latest preview styles.
      const html = renderSchemaDocumentHtml(found.document);
      const landscape = found.document.pageFormat === "a4-landscape";

      let pdf: Buffer;
      try {
        pdf = await htmlToPdfBuffer(html, { landscape });
      } catch (err) {
        console.error("[schemi/documents pdf]", err);
        return jsonError(
          err instanceof Error
            ? err.message
            : "Generazione PDF non riuscita. Riprova tra poco.",
          503,
        );
      }

      if (isR2Configured()) {
        try {
          const pdfKey = `${SCHEMI_DOCS_PREFIX}${session.user.id}/${id}.pdf`;
          await putR2Object({
            key: pdfKey,
            body: pdf,
            contentType: "application/pdf",
          });
          await updateSchemaDocumentPdfKey(session.user.id, id, pdfKey);
        } catch (err) {
          console.error("[schemi/documents pdf cache]", err);
        }
      }

      return new NextResponse(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json({
      id: found.row.id,
      title: found.row.title,
      subject: found.row.subject,
      docType: found.row.docType,
      depth: found.row.depth,
      pageCount: found.row.pageCount ?? estimatePageCount(found.document),
      topics: found.row.topics,
      createdAt: found.row.createdAt,
      document: found.document,
      pdfAvailable: Boolean(found.row.pdfKey),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore.";
    console.error("[schemi/documents GET]", message);
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Non autenticato.", 401);
    const { id } = await ctx.params;
    const body = (await request.json()) as { title?: string };
    const title = String(body.title ?? "").trim();
    if (!title) return jsonError("Titolo non valido.", 400);
    const ok = await renameSchemaDocument(session.user.id, id, title);
    if (!ok) return jsonError("Documento non trovato.", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore.";
    return jsonError(message, 500);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Non autenticato.", 401);
    const { id } = await ctx.params;
    const deleted = await deleteSchemaDocument(session.user.id, id);
    if (!deleted) return jsonError("Documento non trovato.", 404);

    const keys = [deleted.htmlKey, deleted.pdfKey].filter(
      (k): k is string => Boolean(k),
    );
    if (keys.length > 0) await deleteR2Objects(keys);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore.";
    return jsonError(message, 500);
  }
}
