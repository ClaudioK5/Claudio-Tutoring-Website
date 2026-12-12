import "server-only";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";

type PdfOptions = {
  landscape?: boolean;
};

function isServerlessLinux(): boolean {
  return Boolean(process.env.VERCEL) || process.env.AWS_LAMBDA_FUNCTION_NAME != null;
}

function localChromeCandidates(): string[] {
  const fromEnv = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
  const win = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    path.join(
      os.homedir(),
      "AppData",
      "Local",
      "Google",
      "Chrome",
      "Application",
      "chrome.exe",
    ),
  ];
  const unix = [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  return [fromEnv, ...(process.platform === "win32" ? win : unix)].filter(
    (p): p is string => typeof p === "string" && p.length > 0 && fs.existsSync(p),
  );
}

async function launchBrowser() {
  const errors: string[] = [];

  // Production / Vercel: Linux serverless Chromium (never use this on Windows/macOS).
  if (isServerlessLinux()) {
    try {
      const chromium = (await import("@sparticuz/chromium")).default;
      chromium.setGraphicsMode = false;

      const binDir = path.join(
        process.cwd(),
        "node_modules",
        "@sparticuz",
        "chromium",
        "bin",
      );
      const executablePath = fs.existsSync(binDir)
        ? await chromium.executablePath(binDir)
        : await chromium.executablePath();

      return await puppeteer.launch({
        args: await puppeteer.defaultArgs({
          args: chromium.args,
          headless: "shell",
        }),
        defaultViewport: { width: 1240, height: 1754 },
        executablePath,
        headless: "shell",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`serverless-chromium: ${msg}`);
      console.error("[schemi/pdf] serverless chromium failed", err);
    }
  }

  // Local / Windows / macOS: real Chrome or Edge.
  for (const executablePath of localChromeCandidates()) {
    try {
      return await puppeteer.launch({
        executablePath,
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox", "--font-render-hinting=none"],
        defaultViewport: { width: 1240, height: 1754 },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${executablePath}: ${msg}`);
    }
  }

  try {
    return await puppeteer.launch({
      channel: "chrome",
      headless: true,
      defaultViewport: { width: 1240, height: 1754 },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`channel-chrome: ${msg}`);
  }

  throw new Error(
    `Impossibile avviare il browser per il PDF. ${errors.slice(-2).join(" | ") || "Nessun Chrome trovato."}`,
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
    await page.emulateMediaType("print");
    await page.setContent(html, { waitUntil: "load", timeout: 90_000 });
    await new Promise((r) => setTimeout(r, 600));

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
