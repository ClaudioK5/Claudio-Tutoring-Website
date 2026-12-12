/**
 * Always-available client PDF download from the already-rendered HTML template.
 *
 * Important: do NOT assign a full HTML document string to div.innerHTML
 * (browsers discard <html>/<head>/<style>). We mount via iframe srcdoc instead.
 */

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function downloadSchemaPdfFromHtml(input: {
  html: string;
  fileName: string;
}): Promise<void> {
  const html2pdfModule = await import("html2pdf.js");
  const html2pdf = html2pdfModule.default;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "0";
  iframe.style.top = "0";
  iframe.style.width = "210mm";
  iframe.style.height = "297mm";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  iframe.style.zIndex = "-1";
  document.body.appendChild(iframe);

  const safeName =
    input.fileName.replace(/[^\w\-àèéìòùÀÈÉÌÒÙ ]+/gi, "").trim().slice(0, 80) ||
    "schema-claudiotutoring";

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error("Impossibile preparare l'anteprima PDF.");

    doc.open();
    doc.write(input.html);
    doc.close();

    // Let layout + KaTeX fonts settle.
    await wait(450);

    const target =
      (doc.querySelector(".sf-page") as HTMLElement | null) ?? doc.body;

    const landscape = target.classList.contains("landscape");
    if (landscape) {
      iframe.style.width = "297mm";
      iframe.style.height = "210mm";
      await wait(100);
    }

    const options = {
      margin: [6, 6, 8, 6],
      filename: `${safeName}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        windowWidth: target.scrollWidth,
        windowHeight: target.scrollHeight,
      },
      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: landscape ? "landscape" : "portrait",
      },
      pagebreak: { mode: ["css", "legacy"] },
    };

    await html2pdf().set(options as never).from(target).save();
  } finally {
    iframe.remove();
  }
}
