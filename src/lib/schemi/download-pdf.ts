/**
 * Always-available client PDF download from the already-rendered HTML template.
 * Uses html2pdf.js (html2canvas + jsPDF) so we never depend on server Chromium.
 */

export async function downloadSchemaPdfFromHtml(input: {
  html: string;
  fileName: string;
}): Promise<void> {
  const html2pdfModule = await import("html2pdf.js");
  const html2pdf = html2pdfModule.default;

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "210mm";
  host.style.background = "#ffffff";
  host.innerHTML = input.html;
  document.body.appendChild(host);

  const target =
    (host.querySelector(".sf-page") as HTMLElement | null) ?? host;

  const safeName =
    input.fileName.replace(/[^\w\-àèéìòùÀÈÉÌÒÙ ]+/gi, "").trim().slice(0, 80) ||
    "schema-claudiotutoring";

  try {
    const options = {
      margin: [8, 8, 10, 8],
      filename: `${safeName}.pdf`,
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      },
      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: target.classList.contains("landscape")
          ? "landscape"
          : "portrait",
      },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] },
    };

    await html2pdf().set(options as never).from(target).save();
  } finally {
    host.remove();
  }
}
