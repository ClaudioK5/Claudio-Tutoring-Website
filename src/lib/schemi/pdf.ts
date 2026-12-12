import "server-only";

type PdfOptions = {
  landscape?: boolean;
};

async function launchBrowser() {
  const puppeteer = await import("puppeteer-core");

  // 1) Vercel / serverless Chromium
  try {
    const chromium = await import("@sparticuz/chromium");
    return await puppeteer.default.launch({
      args: chromium.default.args,
      defaultViewport: { width: 1240, height: 1754 },
      executablePath: await chromium.default.executablePath(),
      headless: true,
    });
  } catch {
    /* try local browsers */
  }

  // 2) Installed Chrome channel
  try {
    return await puppeteer.default.launch({
      channel: "chrome",
      headless: true,
      defaultViewport: { width: 1240, height: 1754 },
    });
  } catch {
    /* next */
  }

  // 3) Common Windows executable paths
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean) as string[];

  for (const executablePath of candidates) {
    try {
      return await puppeteer.default.launch({
        executablePath,
        headless: true,
        defaultViewport: { width: 1240, height: 1754 },
      });
    } catch {
      /* next */
    }
  }

  throw new Error(
    "Nessun browser trovato per generare il PDF. Installa Chrome oppure configura PUPPETEER_EXECUTABLE_PATH.",
  );
}

/**
 * Convert the exact Schemi HTML template into a downloadable PDF buffer.
 * Uses headless Chromium so layout (columns, boxes, KaTeX) matches the preview.
 */
export async function htmlToPdfBuffer(
  html: string,
  options: PdfOptions = {},
): Promise<Buffer> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 90_000 });
    // Give KaTeX fonts a moment after load.
    await new Promise((r) => setTimeout(r, 800));

    const pdf = await page.pdf({
      format: "A4",
      landscape: Boolean(options.landscape),
      printBackground: true,
      preferCSSPageSize: false,
      margin: { top: "8mm", right: "8mm", bottom: "10mm", left: "8mm" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close().catch(() => undefined);
  }
}
