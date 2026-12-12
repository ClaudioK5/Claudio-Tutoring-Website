import "server-only";

export type PdfValidation = {
  ok: boolean;
  pageCount: number;
  error?: string;
};

/** Basic PDF magic + page count heuristics / pdf-lib if available. */
export async function validateFormularioPdf(buffer: Buffer): Promise<PdfValidation> {
  if (!buffer || buffer.byteLength < 100) {
    return { ok: false, pageCount: 0, error: "PDF vuoto o troppo piccolo." };
  }
  const head = buffer.subarray(0, 5).toString("utf8");
  if (head !== "%PDF-") {
    return { ok: false, pageCount: 0, error: "Il file restituito non è un PDF valido." };
  }

  let pageCount = 0;
  try {
    // Dynamic import so builds don't hard-fail if pdf-lib missing.
    const pdfLib = await import("pdf-lib").catch(() => null);
    if (pdfLib) {
      const doc = await pdfLib.PDFDocument.load(buffer, {
        ignoreEncryption: true,
        updateMetadata: false,
      });
      pageCount = doc.getPageCount();
    } else {
      pageCount = countPagesHeuristic(buffer);
    }
  } catch {
    pageCount = countPagesHeuristic(buffer);
  }

  if (pageCount < 1) {
    return { ok: false, pageCount, error: "Impossibile determinare le pagine del PDF." };
  }
  if (pageCount > 2) {
    return {
      ok: false,
      pageCount,
      error: `Il PDF ha ${pageCount} pagine (massimo consentito: 2).`,
    };
  }
  return { ok: true, pageCount };
}

function countPagesHeuristic(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const pages = text.match(/\/Type\s*\/Page\b/g);
  return pages?.length ?? 0;
}
