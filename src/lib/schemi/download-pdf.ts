/**
 * Direct PDF download (one click → .pdf file).
 * Server renders the same HTML template with Chromium and returns the file.
 */

export async function downloadSchemaPdfDirect(input: {
  documentId: string;
  fileName: string;
  fresh?: boolean;
}): Promise<void> {
  const qs = input.fresh ? "?format=pdf&fresh=1" : "?format=pdf";
  const res = await fetch(`/api/schemi/documents/${input.documentId}${qs}`);

  if (!res.ok) {
    let message = "Download PDF non riuscito.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const safeName =
    input.fileName.replace(/[^\w\-àèéìòùÀÈÉÌÒÙ ]+/gi, "").trim().slice(0, 80) ||
    "schema-claudiotutoring";

  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Optional: print preview (kept for the Stampa button). */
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
