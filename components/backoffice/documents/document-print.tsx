"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { docCss } from "@/components/documents/doc-css";
import { DocPageView } from "@/components/documents/doc-render";
import { buildToc, type DocFull } from "@/lib/documents/types";

/** Feuille de style propre au document imprimé, sans rien du back-office autour (menus, barres, marges). */
const isolatedCss = (paper: string) => `
  @page { size: ${paper}; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  .mdoc-sheets { zoom: 1 !important; display: block !important; margin: 0 !important; }
  .mdoc-sheets section.page { box-shadow: none !important; margin: 0 !important; break-after: page; page-break-after: always; }
  .mdoc-sheets section.page:last-child { break-after: auto; page-break-after: auto; }
`;

/** Page HTML autonome contenant seulement les feuilles du document (styles et polices du site repris). */
export function isolatedDocHtml(sheets: HTMLElement, paper: string, title: string) {
  const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const styles = Array.from(document.querySelectorAll<HTMLElement>('link[rel="stylesheet"], style'))
    .filter((n) => !n.hasAttribute("data-mdoc-screen"))
    .map((n) => n.outerHTML)
    .join("\n");
  return `<!doctype html><html lang="fr" class="${esc(document.documentElement.className)}"><head><meta charset="utf-8"><base href="${esc(location.origin)}/"><title>${esc(title)}</title>${styles}<style>${isolatedCss(paper)}</style></head><body class="${esc(document.body.className)}">${sheets.outerHTML}</body></html>`;
}

/** Charge réellement les polices du site (Poppins, Inter) dans le cadre avant d'imprimer : sinon Chrome imprime avec la police de secours. */
export async function waitForFonts(d: Document) {
  void d.body?.getBoundingClientRect();
  const faces: FontFace[] = [];
  d.fonts?.forEach((f) => { if (!/fallback/i.test(f.family)) faces.push(f); });
  await Promise.race([
    Promise.all(faces.map((f) => f.load().catch(() => null))),
    new Promise((r) => setTimeout(r, 15000)),
  ]);
  await d.fonts?.ready;
  await new Promise((r) => setTimeout(r, 300));
}

/** Imprime le document dans un cadre invisible : les pages tombent exactement sur les feuilles, quel que soit le back-office autour. */
async function printIsolated(sheets: HTMLElement, paper: string, title: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  const w = frame.contentWindow!;
  const d = w.document;
  d.open();
  d.write(isolatedDocHtml(sheets, paper, title));
  d.close();
  await new Promise((r) => (d.readyState === "complete" ? r(null) : frame.addEventListener("load", () => r(null), { once: true })));
  await waitForFonts(d);
  await Promise.race([
    Promise.all([
      d.fonts?.ready,
      ...Array.from(d.images).map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))),
    ]),
    new Promise((r) => setTimeout(r, 15000)),
  ]);
  const cleanup = () => setTimeout(() => frame.remove(), 1000);
  w.addEventListener("afterprint", cleanup, { once: true });
  w.focus();
  w.print();
  setTimeout(() => frame.isConnected && frame.remove(), 120000);
}

/** Aperçu complet et export PDF par l'impression du navigateur (format exact, marges nulles, couleurs gardées). */
export function DocumentPrint({ doc }: { doc: DocFull }) {
  const paper = `${doc.format} ${doc.data.settings.landscape ? "landscape" : "portrait"}`;
  const root = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const exportPdf = async () => {
    if (!root.current || busy) return;
    setBusy(true);
    try { await printIsolated(root.current, paper, document.title); } finally { setBusy(false); }
  };
  const toc = useMemo(() => buildToc(doc.data.pages), [doc.data.pages]);

  useEffect(() => {
    const before = document.title;
    document.title = `${doc.title} - édition ${doc.edition}`;
    return () => { document.title = before; };
  }, [doc.title, doc.edition]);

  useEffect(() => {
    const check = () => {
      const out: number[] = [];
      root.current?.querySelectorAll<HTMLElement>("section.page").forEach((s, i) => {
        const c = s.querySelector<HTMLElement>(".pc");
        if (c && c.scrollHeight > c.clientHeight + 2) out.push(i + 1);
      });
      setOver(out);
    };
    void document.fonts?.ready.then(check);
    const imgs = root.current?.querySelectorAll("img") ?? [];
    imgs.forEach((i) => i.addEventListener("load", check));
    return () => imgs.forEach((i) => i.removeEventListener("load", check));
  }, [doc]);

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: docCss(doc.format, doc.data.settings) }} />
      <style data-mdoc-screen="" dangerouslySetInnerHTML={{ __html: `
        @page { size: ${paper}; margin: 0; }
        @media screen {
          .mdoc-sheets { zoom: ${doc.format === "A5" ? 1 : 0.8}; display: flex; flex-direction: column; align-items: center; gap: 24px; }
          .mdoc-sheets section.page { box-shadow: 0 6px 24px rgba(15,23,42,.18); }
        }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; min-height: 0 !important; height: auto !important; }
          main { padding: 0 !important; }
          div:has(> aside), div:has(> main) { display: block !important; min-height: 0 !important; background: #fff !important; max-width: none !important; }
          body > *:not(:has(.mdoc-sheets)) { display: none !important; }
          .mdoc-toolbar { display: none !important; }
          .mdoc-sheets section.page { break-after: page; page-break-after: always; }
          .mdoc-sheets section.page:last-child { break-after: auto; page-break-after: auto; }
        }
      ` }} />
      <div className="mdoc-toolbar mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <Link href={`/admin/documents/${doc.id}`} className="text-sm text-brand-700 hover:underline">← Revenir à l’éditeur</Link>
        <span className="text-sm font-semibold text-ink">{doc.title} · {doc.data.pages.length} pages · {doc.format}{doc.data.settings.landscape ? " paysage" : ""}</span>
        <button type="button" onClick={exportPdf} disabled={busy} className="ml-auto rounded-md bg-brand-700 px-5 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">{busy ? "Préparation…" : "Exporter en PDF"}</button>
        <p className="w-full text-xs text-muted">Dans la fenêtre qui s’ouvre, choisissez la destination « Enregistrer au format PDF ». Le document est imprimé seul, au format {doc.format}, sans les menus du back-office. Utilisez Chrome pour un rendu identique.</p>
        {over.length ? <p role="alert" className="w-full rounded bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Contenu coupé en page {over.join(", ")} : revenez à l’éditeur pour le raccourcir ou le répartir sur une nouvelle page.</p> : null}
      </div>
      <div ref={root} className="mdoc mdoc-sheets">
        {doc.data.pages.map((p, i) => <DocPageView key={p.id} page={p} index={i} meta={doc} data={doc.data} toc={toc} />)}
      </div>
    </div>
  );
}
