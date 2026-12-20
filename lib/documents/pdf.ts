import "server-only";
import { existsSync } from "node:fs";
import type { Browser } from "puppeteer-core";

/**
 * Vrai fichier PDF fabriqué par le serveur : même rendu dans tous les navigateurs.
 * (La fenêtre d'impression de Safari garde ses propres marges et décale les pages.)
 * Chrome sans fenêtre : version allégée sur Vercel, Chrome installé sur un Mac en local.
 */
const LOCAL_CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function openBrowser(): Promise<Browser> {
  const puppeteer = await import("puppeteer-core");
  if (!process.env.VERCEL) {
    if (!existsSync(LOCAL_CHROME)) throw new Error("Chrome introuvable en local");
    return puppeteer.launch({ executablePath: LOCAL_CHROME, headless: true });
  }
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({ args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }), executablePath: await chromium.executablePath(), headless: "shell" });
}

/** PDF d'une page publique du site, telle qu'elle s'imprime (sans cookie ni session). */
export async function pdfOfPage(url: string): Promise<Uint8Array> {
  const browser = await openBrowser();
  try {
    const page = await browser.newPage();
    const res = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    if (!res?.ok()) throw new Error(`page indisponible (${res?.status() ?? "sans réponse"})`);
    return await page.pdf({ preferCSSPageSize: true, printBackground: true, timeout: 20_000 });
  } finally {
    await browser.close().catch(() => undefined);
  }
}

/** Ouvre la page d'aperçu du document, n'en garde que les feuilles, et renvoie le PDF. */
export async function pdfOfPreview(url: string, cookies: { name: string; value: string }[]): Promise<Uint8Array> {
  const browser = await openBrowser();
  try {
    const page = await browser.newPage();
    if (cookies.length) await browser.setCookie(...cookies.map((c) => ({ ...c, domain: new URL(url).hostname, path: "/", httpOnly: true, secure: url.startsWith("https:") })));
    const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    if (!res?.ok()) throw new Error(`aperçu indisponible (${res?.status() ?? "sans réponse"})`);
    await page.waitForFunction("typeof window.__mdocPdf === 'function'", { timeout: 20_000 });
    await page.evaluate("window.__mdocPdf()");
    return await page.pdf({ preferCSSPageSize: true, printBackground: true, timeout: 45_000 });
  } finally {
    await browser.close().catch(() => undefined);
  }
}
