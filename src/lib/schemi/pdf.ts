import "server-only";

/**
 * HTML → PDF via Chromium when available (Vercel/@sparticuz or local puppeteer).
 * Falls back to null so callers can serve printable HTML instead.
 */
export async function htmlToPdfBuffer(html: string): Promise<Buffer | null> {
  try {
    // Dynamic imports keep the route loadable if packages aren't installed yet.
    const puppeteer = await import("puppeteer-core");

    let browser;
    try {
      const chromium = await import("@sparticuz/chromium");
      browser = await puppeteer.default.launch({
        args: chromium.default.args,
        defaultViewport: { width: 1240, height: 1754 },
        executablePath: await chromium.default.executablePath(),
        headless: true,
      });
    } catch {
      // Local Windows / macOS: try system Chrome via puppeteer-core channel
      browser = await puppeteer.default.launch({
        channel: "chrome",
        headless: true,
        defaultViewport: { width: 1240, height: 1754 },
      });
    }

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load", timeout: 60_000 });
      await new Promise((r) => setTimeout(r, 400));
      const pdf = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "10mm", right: "10mm", bottom: "12mm", left: "10mm" },
      });
      return Buffer.from(pdf);
    } finally {
      await browser.close().catch(() => undefined);
    }
  } catch (err) {
    console.error("[schemi/pdf] PDF generation unavailable:", err);
    return null;
  }
}
