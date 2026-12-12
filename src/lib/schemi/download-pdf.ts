/**
 * Direct PDF download (one click → .pdf file stored on R2 from OpenAI).
 */

export async function downloadSchemaPdfDirect(input: {
  documentId: string;
  fileName: string;
}): Promise<void> {
  const res = await fetch(
    `/api/schemi/documents/${input.documentId}?format=pdf`,
  );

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
