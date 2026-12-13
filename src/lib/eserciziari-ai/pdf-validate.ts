import "server-only";

import { PDFDocument } from "pdf-lib";

export type PdfValidation = {
  ok: boolean;
  pageCount: number;
  error?: string;
};

/** Eserciziari can be longer than formulari — allow 1–40 pages. */
export async function validateEserciziarioPdf(
  buffer: Buffer,
): Promise<PdfValidation> {
  try {
    if (!buffer?.length || buffer.length < 100) {
      return { ok: false, pageCount: 0, error: "PDF vuoto o corrotto." };
    }
    const head = buffer.subarray(0, 5).toString("utf8");
    if (!head.startsWith("%PDF")) {
      return { ok: false, pageCount: 0, error: "File non riconosciuto come PDF." };
    }
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pageCount = doc.getPageCount();
    if (pageCount < 1) {
      return { ok: false, pageCount, error: "PDF senza pagine." };
    }
    if (pageCount > 40) {
      return {
        ok: false,
        pageCount,
        error: `PDF troppo lungo (${pageCount} pagine). Riprova.`,
      };
    }
    return { ok: true, pageCount };
  } catch (err) {
    return {
      ok: false,
      pageCount: 0,
      error: err instanceof Error ? err.message : "Validazione PDF fallita.",
    };
  }
}
