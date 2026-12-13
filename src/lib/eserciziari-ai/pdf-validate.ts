import "server-only";

import { PDFDocument } from "pdf-lib";

export type PdfValidation = {
  ok: boolean;
  pageCount: number;
  imageCount: number;
  error?: string;
};

const EMPTY_PROMPT = /determina tutte le primitive|studiare la serie\.?\s*$/i;

function countImageXObjects(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const subtype = text.match(/\/Subtype\s*\/Image\b/g);
  if (subtype?.length) return subtype.length;
  const xobj = text.match(/\/XObject\b/g);
  return xobj?.length ?? 0;
}

function extractLatin1Sample(buffer: Buffer): string {
  return buffer.toString("latin1").replace(/[^\x09\x0a\x0d\x20-\x7eÀ-ÿ]/g, " ");
}

/** Structural PDF checks + catalog density (math is rendered as PNG images). */
export async function validateEserciziarioPdf(
  buffer: Buffer,
  opts?: { exerciseCount?: number },
): Promise<PdfValidation> {
  const exerciseCount = opts?.exerciseCount ?? 5;
  try {
    if (!buffer?.length || buffer.length < 100) {
      return {
        ok: false,
        pageCount: 0,
        imageCount: 0,
        error: "PDF vuoto o corrotto.",
      };
    }
    const head = buffer.subarray(0, 5).toString("utf8");
    if (!head.startsWith("%PDF")) {
      return {
        ok: false,
        pageCount: 0,
        imageCount: 0,
        error: "File non riconosciuto come PDF.",
      };
    }
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pageCount = doc.getPageCount();
    const imageCount = countImageXObjects(buffer);

    if (pageCount < 1) {
      return { ok: false, pageCount, imageCount, error: "PDF senza pagine." };
    }
    if (pageCount > 40) {
      return {
        ok: false,
        pageCount,
        imageCount,
        error: `PDF troppo lungo (${pageCount} pagine). Riprova.`,
      };
    }

    const sample = extractLatin1Sample(buffer);
    if (EMPTY_PROMPT.test(sample) && imageCount < exerciseCount) {
      return {
        ok: false,
        pageCount,
        imageCount,
        error:
          "Le tracce sono prompt vuoti senza formule. Ogni esercizio deve mostrare l'oggetto matematico.",
      };
    }

    // trace + result (+ steps) are mathtext PNGs. Empty numbered lists have almost none.
    const minImages = Math.max(4, exerciseCount * 2);
    if (imageCount < minImages) {
      return {
        ok: false,
        pageCount,
        imageCount,
        error: `Il PDF non ha abbastanza formule renderizzate (catalogo: una formula per traccia e una per risultato). Trovate ${imageCount} immagini, attese almeno ${minImages}.`,
      };
    }

    return { ok: true, pageCount, imageCount };
  } catch (err) {
    return {
      ok: false,
      pageCount: 0,
      imageCount: 0,
      error: err instanceof Error ? err.message : "Validazione PDF fallita.",
    };
  }
}
