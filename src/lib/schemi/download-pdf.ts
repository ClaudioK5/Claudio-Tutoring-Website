/**
 * PDF = same HTML as the on-screen preview.
 * We use the browser print engine ("Salva come PDF") so columns, boxes and KaTeX
 * match the preview 1:1. html2pdf/html2canvas is avoided — it breaks CSS columns.
 */

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Open the exact document HTML and trigger print → user picks "Salva come PDF".
 */
export async function downloadSchemaPdfFromHtml(input: {
  html: string;
  fileName: string;
}): Promise<void> {
  const w = window.open("", "_blank");
  if (!w) {
    throw new Error(
      "Popup bloccato dal browser. Consenti i popup per scaricare il PDF.",
    );
  }

  const title =
    input.fileName.replace(/[^\w\-àèéìòùÀÈÉÌÒÙ ]+/gi, "").trim().slice(0, 80) ||
    "schema-claudiotutoring";

  w.document.open();
  w.document.write(input.html);
  w.document.close();
  w.document.title = title;

  // Wait for layout/fonts, then print (same renderer as the preview).
  await wait(500);
  w.focus();
  w.print();
}

/** Print an already-mounted preview iframe (identical to what the student sees). */
export function printSchemaPreviewIframe(
  iframe: HTMLIFrameElement | null,
): void {
  const win = iframe?.contentWindow;
  if (!win) {
    throw new Error("Anteprima non pronta. Attendi un secondo e riprova.");
  }
  win.focus();
  win.print();
}
