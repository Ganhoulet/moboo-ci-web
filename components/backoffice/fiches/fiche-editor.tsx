"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { FicheSheets, ficheCss } from "@/components/fiches/fiche-sheets";
import { MagazineSheets, magazineCss } from "@/components/fiches/magazine-sheets";
import { uploadDocImageAction } from "@/app/admin/documents/actions";
import { fileToDataUri } from "@/lib/file-data-uri";
import { duplicateDocumentAction } from "@/app/admin/documents/actions";
import { loadMarketAction } from "@/app/admin/fiches/market-actions";
import { DATA_KINDS, DEFAULT_DATA_PAGES, kindInfo, newBlock, type DataBlock, type DataKind, type DataRow } from "@/lib/fiches/market";
import { autoFillAction, refreshEditionAction, saveFicheAction, searchFicheListingsAction, type FicheDoc, type FicheSearch, type FicheSearchResult } from "@/app/admin/fiches/actions";
import { cellMetrics, COMMUNES, DESIGNS, faces, formatAmount, magBuckets, magCapacity, MAG_SLOTS, MAG_THEMES, OFFERS, pageScale, PAPERS, perFace, TX_LABEL, type FicheData, type FicheItem, type FicheSettings, type FicheTx, type MagAd, type MagRubric, type PaperKey } from "@/lib/fiches/fiche";

const TYPES = [["", "Tous les types"], ["appartement", "Appartement"], ["maison", "Maison"], ["villa", "Villa"], ["studio", "Studio"], ["duplex", "Duplex"], ["immeuble", "Immeuble"], ["magasin", "Magasin"], ["bureau", "Bureau"], ["terrain", "Terrain"], ["entrepot", "Entrepôt"]];
const input = "w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-brand-600 focus:outline-none";
const btn = "rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block text-sm"><span className="mb-1 block font-semibold text-slate-700">{label}</span>{children}{hint ? <span className="mt-0.5 block text-xs text-muted">{hint}</span> : null}</label>;
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
}

/** Générateur de fiches d'annonces : sélection, mise en page, textes, aperçu et export PDF. */
export function FicheEditor({ doc }: { doc: FicheDoc }) {
  const router = useRouter();
  const [meta, setMeta] = useState({ title: doc.title, edition: doc.edition, editionDate: doc.editionDate, status: doc.status });
  const [data, setData] = useState<FicheData>(doc.data);
  const [tab, setTab] = useState<"annonces" | "page" | "textes" | "chiffres">("annonces");
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, startSave] = useTransition();
  const [origin, setOrigin] = useState("https://moboo.ci");
  const [zoom, setZoom] = useState(0.55);
  useEffect(() => setOrigin(window.location.origin), []);

  const s = data.settings;
  const base = (s.siteBase.trim() || origin).replace(/\/+$/, "");
  const setS = (p: Partial<FicheSettings>) => { setData((d) => ({ ...d, settings: { ...d.settings, ...p } })); setDirty(true); };
  const setItems = (f: (l: FicheItem[]) => FicheItem[]) => { setData((d) => ({ ...d, items: f(d.items) })); setDirty(true); };
  const setM = (p: Partial<typeof meta>) => { setMeta((m) => ({ ...m, ...p })); setDirty(true); };

  useEffect(() => {
    const before = document.title;
    document.title = `${meta.title} - édition ${meta.edition}`;
    return () => { document.title = before; };
  }, [meta.title, meta.edition]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = () => startSave(async () => {
    const r = await saveFicheAction(doc.id, meta, data);
    setMsg(r.ok ? { ok: true, text: "Enregistré." } : { ok: false, text: r.error ?? "Enregistrement impossible." });
    if (r.ok) setDirty(false);
  });
  const [updating, startUpdate] = useTransition();
  const updateEdition = () => startUpdate(async () => {
    setMsg(null);
    const r = await refreshEditionAction(data.items, s.autoCriteria);
    let next: FicheData = { ...data, items: r.items };
    if (s.mode === "magazine" && s.magDataPages.length) {
      const m = await loadMarketAction(s.magZone, s.magDataPages.flat());
      let i = 0;
      next = { ...next, settings: { ...next.settings, magDataPages: s.magDataPages.map((pg) => pg.map(() => m.blocks[i++])) } };
    }
    setData(next); setDirty(true);
    const { report: t } = r;
    const parts = [`${t.checked} annonces vérifiées`];
    if (t.gone.length) parts.push(`${t.gone.length} plus en ligne${t.replaced ? ` (${t.replaced} remplacée${t.replaced > 1 ? "s" : ""})` : ""}${t.notReplaced ? `, ${t.notReplaced} retirée${t.notReplaced > 1 ? "s" : ""} sans remplaçant` : ""}`);
    if (t.priceChanged.length) parts.push(`${t.priceChanged.length} prix mis à jour`);
    if (!t.gone.length && !t.priceChanged.length) parts.push("tout est à jour");
    if (s.mode === "magazine" && s.magDataPages.length) parts.push("chiffres recalculés");
    setMsg({ ok: true, text: parts.join(" · ") + ". Pensez à enregistrer." });
  });
  const nextEdition = () => startSave(async () => {
    if (dirty) { const r = await saveFicheAction(doc.id, meta, data); if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Enregistrement impossible." }); return; } }
    const r = await duplicateDocumentAction(doc.id, "edition");
    if (r.ok && r.id) { setDirty(false); router.push(`/admin/fiches/${r.id}`); } else setMsg({ ok: false, text: r.error ?? "Copie impossible." });
  });

  const m = cellMetrics(s);
  const { w, h } = pageScale(s);
  const mag = s.mode === "magazine";
  const nFaces = mag ? 4 : faces(data.items, s).length;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: (mag ? magazineCss(s) : ficheCss(s)) + `
        @media screen { .fz-sheets { display: flex; flex-direction: column; align-items: center; gap: 20px; } .fz-sheets .fz-page { box-shadow: 0 6px 24px rgba(15,23,42,.18); } }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; min-height: 0 !important; height: auto !important; }
          main { padding: 0 !important; }
          div:has(> aside), div:has(> main) { display: block !important; min-height: 0 !important; background: #fff !important; max-width: none !important; }
          body > *:not(:has(.fz-sheets)) { display: none !important; }
          .fz-noprint { display: none !important; }
          .fz-wrap { display: block !important; }
          .fz-preview { overflow: visible !important; max-height: none !important; background: none !important; padding: 0 !important; border: 0 !important; }
          .fz-sheets { zoom: 1 !important; }
          .fz-sheets .fz-page { break-after: page; page-break-after: always; box-shadow: none !important; }
          .fz-sheets .fz-page:last-child { break-after: auto; page-break-after: auto; }
        }` }} />

      <div className="fz-noprint mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <Link href="/admin/fiches" className="text-sm text-brand-700 hover:underline">← Fiches</Link>
        <input className={input + " max-w-xs font-semibold"} value={meta.title} onChange={(e) => setM({ title: e.target.value })} aria-label="Nom de la fiche" />
        <span className="text-sm text-muted">{data.items.length} annonce{data.items.length > 1 ? "s" : ""} · {mag ? `magazine 4 pages · ${s.magPage === "tabloid" ? "tabloïd" : "A4"}${s.magPrint === "a3" ? " (feuille à plier)" : ""}` : `${nFaces} face${nFaces > 1 ? "s" : ""} · ${s.paper === "custom" ? `${w} × ${h} mm` : s.paper}`}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {msg ? <span className={"text-sm font-semibold " + (msg.ok ? "text-emerald-700" : "text-red-700")}>{msg.text}</span> : null}
          {dirty ? <span className="text-xs text-amber-700">Modifications non enregistrées</span> : null}
          <button type="button" className={btn} onClick={updateEdition} disabled={saving || updating || !data.items.length} title="Vérifie chaque annonce (toujours en ligne, prix du jour), remplace celles qui ont disparu et recalcule les chiffres">{updating ? "Vérification…" : "Mettre à jour cette édition"}</button>
          <button type="button" className={btn} onClick={nextEdition} disabled={saving} title="Copie cette fiche en édition n° suivante">Édition suivante</button>
          <button type="button" className={btn} onClick={save} disabled={saving}>{saving ? "…" : "Enregistrer"}</button>
          <button type="button" onClick={() => window.print()} className="rounded-md bg-brand-700 px-4 py-1.5 text-sm font-bold text-white hover:bg-brand-800">Exporter en PDF</button>
        </div>
        <p className="w-full text-xs text-muted">PDF : dans la fenêtre d’impression, choisissez « Enregistrer au format PDF », marges « Aucune » et cochez « Graphiques d’arrière-plan » (Chrome conseillé). Pour l’imprimeur, recto-verso « bord long ».</p>
      </div>

      <div className="fz-wrap grid gap-4 lg:grid-cols-[400px_1fr]">
        <div className="fz-noprint space-y-3">
          <div className="rounded-lg bg-white p-2 shadow-sm ring-1 ring-slate-200">
            <p className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">Type de document</p>
            <div className="grid grid-cols-2 gap-1 text-sm font-semibold">
              {([["fiches", "Fiches d’annonces", "Grille, A4 recto-verso, A3, A5…"], ["magazine", "Magazine dépliant", "4 pages par rubriques, à plier"]] as const).map(([k, l, h]) => (
                <button key={k} type="button" onClick={() => setS({ mode: k })} className={"rounded-md border px-2 py-1.5 text-left " + (s.mode === k ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-700 hover:bg-slate-50")}>{l}<span className="block text-[11px] font-normal text-muted">{h}</span></button>
              ))}
            </div>
          </div>
          <div className="flex rounded-lg bg-slate-100 p-1 text-sm font-semibold">
            {(([["annonces", "Annonces"], ["page", "Mise en page"], ["textes", "Textes"], ["chiffres", "Chiffres"]] as const).filter(([k]) => k !== "chiffres" || mag)).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={"flex-1 rounded-md px-3 py-1.5 " + (tab === k ? "bg-white text-ink shadow-sm" : "text-slate-600")}>{l}</button>
            ))}
          </div>
          {tab === "annonces" ? <><AutoFillPanel s={s} setS={setS} items={data.items} setItems={setItems} magazine={mag} /><ListingsPanel items={data.items} setItems={setItems} max={perFace(s)} magazine={mag} /></> : null}
          {tab === "page" ? (mag ? <MagLayoutPanel s={s} setS={setS} items={data.items} base={base} origin={origin} /> : <LayoutPanel s={s} setS={setS} qrPrinted={m.qrPrinted} base={base} origin={origin} />) : null}
          {tab === "chiffres" && mag ? <DataPanel s={s} setS={setS} /> : null}
          {tab === "textes" ? <TextsPanel s={s} setS={setS} meta={meta} setM={setM} faces={nFaces} /> : null}
        </div>

        <div className="fz-preview max-h-[calc(100vh-140px)] overflow-auto rounded-lg bg-slate-200 p-4">
          <div className="fz-noprint mb-2 flex items-center justify-end gap-2 text-xs text-slate-600">Zoom
            <input type="range" min={0.3} max={1} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          </div>
          <div className="fz-sheets" style={{ zoom }}>
            {mag ? <MagazineSheets data={data} meta={{ edition: meta.edition, editionDate: meta.editionDate }} base={base} /> : <FicheSheets data={data} meta={{ edition: meta.edition, editionDate: meta.editionDate }} base={base} />}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Annonces : recherche, sélection, ordre ────────────────────────────────
function ListingsPanel({ items, setItems, max, magazine }: { items: FicheItem[]; setItems: (f: (l: FicheItem[]) => FicheItem[]) => void; max: number; magazine: boolean }) {
  const [f, setF] = useState<FicheSearch>({ tx: "rent", commune: "Yopougon", complete: true, page: 1 });
  const [res, setRes] = useState<FicheSearchResult | null>(null);
  const [loading, start] = useTransition();
  const picked = useMemo(() => new Set(items.map((x) => x.key)), [items]);
  const run = (page = 1) => start(async () => { const r = await searchFicheListingsAction({ ...f, page }); setRes(r); });
  // Pas deux fois le même bien (même annonce ou même photo).
  const add = (l: FicheItem[]) => setItems((cur) => [...cur, ...l.filter((x) => !cur.some((c) => c.key === x.key || (!!x.image && c.image === x.image)))]);
  const move = (i: number, d: number) => setItems((cur) => { const a = [...cur]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const edit = (i: number, p: Partial<FicheItem>) => setItems((cur) => cur.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const fresh = res?.items.filter((x) => !picked.has(x.key)) ?? [];

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold text-ink">Trouver des annonces</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Offre">
            <select className={input} value={f.tx} onChange={(e) => setF({ ...f, tx: e.target.value as FicheTx })}>
              {OFFERS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Commune">
            <input className={input} list="fz-communes" value={f.commune ?? ""} placeholder="Toutes" onChange={(e) => setF({ ...f, commune: e.target.value })} />
          </Field>
          {f.tx === "rent" || f.tx === "sale" ? (
            <Field label="Type de bien">
              <select className={input} value={f.type ?? ""} onChange={(e) => setF({ ...f, type: e.target.value })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </Field>
          ) : null}
          <Field label="Quartier ou mot"><input className={input} value={f.q ?? ""} placeholder="ex. Niangon" onChange={(e) => setF({ ...f, q: e.target.value })} /></Field>
          {f.tx === "rent" || f.tx === "sale" || f.tx === "terrain" ? <Field label="Prix min (FCFA)"><input className={input} inputMode="numeric" value={f.priceMin ?? ""} onChange={(e) => setF({ ...f, priceMin: Number(e.target.value.replace(/\D/g, "")) || undefined })} /></Field> : null}
          <Field label="Prix max (FCFA)"><input className={input} inputMode="numeric" value={f.priceMax ?? ""} onChange={(e) => setF({ ...f, priceMax: Number(e.target.value.replace(/\D/g, "")) || undefined })} /></Field>
        </div>
        <Check label="Seulement les annonces complètes (photo et prix crédible)" checked={f.complete !== false} onChange={(v) => setF({ ...f, complete: v })} />
        <button type="button" onClick={() => run(1)} disabled={loading} className="w-full rounded-md bg-brand-700 px-3 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">{loading ? "Recherche…" : "Rechercher"}</button>
      </div>

      {res ? (
        <div className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
            <span>Page {res.page}/{Math.max(1, res.pages)} · {res.total} au total{res.dropped ? ` · ${res.dropped} écartée${res.dropped > 1 ? "s" : ""}` : ""}</span>
            <span className="flex gap-1">
              <button type="button" className={btn + " !px-2 !py-0.5 text-xs"} disabled={loading || res.page <= 1} onClick={() => run(res.page - 1)}>←</button>
              <button type="button" className={btn + " !px-2 !py-0.5 text-xs"} disabled={loading || res.page >= res.pages} onClick={() => run(res.page + 1)}>→</button>
            </span>
          </div>
          {fresh.length ? <button type="button" className={btn + " mb-2 w-full"} onClick={() => add(fresh)}>Ajouter les {fresh.length} annonces de cette page</button> : null}
          {!res.items.length ? <p className="py-4 text-center text-sm text-muted">Aucune annonce sur cette page. Essayez la page suivante ou d’autres filtres.</p> : null}
          <ul className="max-h-80 divide-y divide-slate-100 overflow-auto">
            {res.items.map((x) => (
              <li key={x.key} className="flex items-center gap-2 py-1.5">
                <img src={x.image} alt="" className="h-10 w-14 flex-none rounded object-cover" />
                <div className="min-w-0 flex-1 text-xs"><p className="truncate font-semibold text-ink">{x.title}</p><p className="truncate text-muted">{formatAmount(x.price)} FCFA {x.unit} · {x.zone}</p></div>
                {picked.has(x.key) ? <span className="text-xs font-semibold text-emerald-700">Ajoutée</span>
                  : <button type="button" className={btn + " !px-2 !py-0.5 text-xs"} onClick={() => add([x])}>Ajouter</button>}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-bold text-ink">Sélection ({items.length}) {magazine ? null : <span className="font-normal text-muted">· {max} par face</span>}</p>
          {items.length ? <button type="button" className="text-xs font-semibold text-red-700 hover:underline" onClick={() => { if (confirm("Retirer toutes les annonces de la fiche ?")) setItems(() => []); }}>Tout retirer</button> : null}
        </div>
        {magazine ? <MagCounts items={items} /> : null}
        {!items.length ? <p className="py-3 text-center text-sm text-muted">Recherchez puis ajoutez des annonces.</p> : null}
        <ol className="max-h-[420px] space-y-1.5 overflow-auto">
          {items.map((x, i) => (
            <li key={x.key} className={"rounded-md border p-1.5 " + (!magazine && i % max === 0 && i ? "border-t-4 border-t-orange-400" : "border-slate-200")}>
              {!magazine && i % max === 0 ? <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-orange-700">Face {i / max + 1}</p> : null}
              <div className="flex items-start gap-2">
                <span className="mt-1 w-5 flex-none text-right text-xs font-bold text-slate-500">{i + 1}</span>
                <img src={x.image} alt="" className="h-10 w-12 flex-none rounded object-cover" />
                <div className="min-w-0 flex-1 space-y-1">
                  <input className={input + " !py-0.5 text-xs font-semibold"} value={x.title} onChange={(e) => edit(i, { title: e.target.value })} aria-label="Titre affiché" />
                  <div className="flex gap-1">
                    <input className={input + " !py-0.5 text-xs"} value={x.zone} onChange={(e) => edit(i, { zone: e.target.value })} aria-label="Zone affichée" />
                    <span className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{TX_LABEL[x.tx]}</span>
                  </div>
                  <p className="text-[11px] text-muted">{formatAmount(x.price)} FCFA {x.unit} · <a href={x.path} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">voir la fiche</a></p>
                </div>
                <div className="flex flex-none flex-col gap-0.5">
                  <button type="button" className="rounded px-1 text-xs hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">▲</button>
                  <button type="button" className="rounded px-1 text-xs hover:bg-slate-100 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">▼</button>
                  <button type="button" className="rounded px-1 text-xs text-red-700 hover:bg-red-50" onClick={() => setItems((cur) => cur.filter((c) => c.key !== x.key))} aria-label="Retirer">✕</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function GroupBySelect({ s, setS }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void }) {
  return (
    <Field label="Ranger les annonces par" hint="Un ruban bleu marque le début de chaque zone ; en liste sur 1 colonne, un titre par zone.">
      <select className={input} value={s.groupBy === "none" && s.mode !== "magazine" && s.design === "liste" && s.groupByCommune ? "commune" : s.groupBy}
        onChange={(e) => setS({ groupBy: e.target.value as FicheSettings["groupBy"], groupByCommune: e.target.value !== "none" })}>
        <option value="none">Ordre de la sélection</option><option value="quartier">Quartier</option><option value="commune">Commune</option>
      </select>
    </Field>
  );
}

// ─── Remplissage automatique ──────────────────────────────────────────────
const CITIES = ["Abidjan", "Grand-Bassam", "Bingerville", "Songon", "Anyama", "Yamoussoukro", "Bouaké", "San-Pédro", "Assinie", "Jacqueville", "Korhogo", "Daloa"];
const PLACE_LISTS = (
  <>
    <datalist id="fz-communes">{COMMUNES.map((c) => <option key={c} value={c} />)}</datalist>
    <datalist id="fz-cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
  </>
);
const TITLE_BY_TX: Record<FicheTx, string> = { rent: "Biens à louer", sale: "Biens à vendre", terrain: "Terrains à vendre", furnished: "Résidences meublées", event: "Espaces événementiels" };
const roundStamp = (n: number) => (n >= 20 ? `${Math.floor(n / 10) * 10}+` : String(n));

function AutoFillPanel({ s, setS, items, setItems, magazine }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void; items: FicheItem[]; setItems: (f: (l: FicheItem[]) => FicheItem[]) => void; magazine: boolean }) {
  const [open, setOpen] = useState(!items.length);
  const [city, setCity] = useState("Abidjan");
  const [commune, setCommune] = useState("Yopougon");
  const [quartiers, setQuartiers] = useState("");
  const [rubrics, setRubrics] = useState<FicheTx[]>(magazine ? ["rent", "sale", "terrain", "furnished", "event"] : ["rent"]);
  const [types, setTypes] = useState<string[]>([]);
  const [priceMin, setPriceMin] = useState<number | undefined>();
  const [priceMax, setPriceMax] = useState<number | undefined>();
  const [count, setCount] = useState(Math.max(perFace(s) * 2, 10));
  const [replace, setReplace] = useState(true);
  const [withData, setWithData] = useState(!s.magDataPages.length);
  const [dataCount, setDataCount] = useState(Math.max(1, s.magDataPages.length || 2));
  const [groupBy, setGroupBy] = useState<FicheSettings["groupBy"]>(s.groupBy);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => { setRubrics(magazine ? ["rent", "sale", "terrain", "furnished", "event"] : ["rent"]); }, [magazine]);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const run = () => start(async () => {
    if (!rubrics.length) { setMsg({ ok: false, text: "Cochez au moins une rubrique." }); return; }
    const qs = quartiers.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    const want: Partial<Record<FicheTx, number>> = {};
    if (magazine) rubrics.forEach((k) => { want[k] = magCapacity(k as MagRubric); });
    else { const per = Math.floor(count / rubrics.length); rubrics.forEach((k, i) => { want[k] = per + (i < count % rubrics.length ? 1 : 0); }); }
    setMsg(null);
    const r = await autoFillAction({ city: city.trim() || undefined, commune: commune.trim() || undefined, quartiers: qs, types, priceMin, priceMax, want, exclude: replace ? [] : items.map((x) => x.key) });
    if (!r.items.length) { setMsg({ ok: false, text: "Aucune annonce complète trouvée pour ce lieu et ces critères. Élargissez la zone ou retirez des filtres." }); return; }
    setItems((cur) => (replace ? r.items : [...cur, ...r.items]));
    // Titres, bandeau et pastille suivent le lieu choisi.
    const where = qs.length ? qs.join(", ") : commune.trim() || city.trim() || "Abidjan";
    const area = commune.trim() || city.trim() || where;
    const only = rubrics.length === 1 ? rubrics[0] : null;
    const p: Partial<FicheSettings> = {
      title: `${only ? TITLE_BY_TX[only] : "Annonces immobilières"} à ${where}`,
      groupBy: groupBy === "none" && qs.length > 1 ? "quartier" : groupBy,
      autoCriteria: { city: city.trim(), commune: commune.trim(), quartiers: qs, types, priceMin, priceMax, rubrics, count },
    };
    if (magazine) {
      Object.assign(p, {
        magTitle: where, magBand: `Le Mag immo · Spécial ${where}`,
        magSections: Object.fromEntries((Object.keys(s.magSections) as MagRubric[]).map((k) => [k, { ...s.magSections[k], on: rubrics.includes(k) }])),
        magCover: [], magZone: area,
      });
      // Pages « Chiffres du marché » : créées si demandé, puis remplies pour la zone.
      const basePages = withData
        ? Array.from({ length: dataCount }, (_, i) => s.magDataPages[i] ?? DEFAULT_DATA_PAGES[i].map((k) => newBlock(k, s.magZone)))
        : s.magDataPages;
      if (basePages.length) {
        const flat = basePages.flat().map((b) => (b.title === kindInfo(b.kind).title(s.magZone) ? { ...b, title: kindInfo(b.kind).title(area) } : b));
        const m = await loadMarketAction(area, flat);
        let i = 0;
        p.magDataPages = basePages.map((pg) => pg.map(() => m.blocks[i++]));
      }
      const t = r.totals.rent ?? 0;
      if (t) Object.assign(p, { magStampValue: roundStamp(t), magStampText: `biens à louer à ${area} sur Moboo.ci` });
    }
    setS(p);
    const lines = rubrics.map((k) => `${MAG_SLOTS[k as MagRubric]?.label ?? k} ${r.got[k] ?? 0}/${want[k]}`);
    const short = rubrics.filter((k) => (r.got[k] ?? 0) < (want[k] ?? 0));
    setMsg({ ok: !short.length, text: `${r.items.length} annonces ajoutées : ${lines.join(" · ")}.${short.length ? " Pas assez d’annonces complètes pour certaines rubriques : élargissez la zone ou complétez à la main." : ""}` });
    setOpen(false);
  });

  return (
    <div className="rounded-lg bg-white shadow-sm ring-1 ring-brand-200">
      {PLACE_LISTS}
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-left">
        <span className="text-sm font-bold text-brand-800">⚡ Remplir automatiquement</span><span className="text-xs text-brand-700">{open ? "Fermer" : "Ouvrir"}</span>
      </button>
      {msg ? <p className={"mx-3 mt-2 rounded px-2 py-1 text-xs font-semibold " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>{msg.text}</p> : null}
      {open ? (
        <div className="space-y-2 p-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ville"><input className={input} list="fz-cities" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Abidjan" /></Field>
            <Field label="Commune"><input className={input} list="fz-communes" value={commune} onChange={(e) => setCommune(e.target.value)} placeholder="Toutes" /></Field>
          </div>
          <Field label="Quartiers (facultatif)" hint="Séparés par des virgules, ex. Niangon, Maroc, Toit rouge. Vide : toute la commune.">
            <input className={input} value={quartiers} onChange={(e) => setQuartiers(e.target.value)} placeholder="Niangon, Maroc" />
          </Field>
          <div>
            <p className="mb-1 text-sm font-semibold text-slate-700">Rubriques</p>
            <div className="flex flex-wrap gap-1.5">
              {OFFERS.map((o) => (
                <button key={o.key} type="button" onClick={() => setRubrics(toggle(rubrics, o.key))} className={"rounded-full border px-2.5 py-1 text-xs font-semibold " + (rubrics.includes(o.key) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-slate-600")}>{o.label}</button>
              ))}
            </div>
          </div>
          {rubrics.includes("rent") || rubrics.includes("sale") ? (
            <div>
              <p className="mb-1 text-sm font-semibold text-slate-700">Types de bien <span className="font-normal text-muted">(location et vente ; aucun = tous)</span></p>
              <div className="flex flex-wrap gap-1.5">
                {TYPES.filter(([k]) => k && k !== "terrain").map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setTypes(toggle(types, k))} className={"rounded-full border px-2.5 py-1 text-xs font-semibold " + (types.includes(k) ? "border-orange-600 bg-orange-600 text-white" : "border-slate-300 text-slate-600")}>{l}</button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Prix min (FCFA)"><input className={input} inputMode="numeric" value={priceMin ?? ""} onChange={(e) => setPriceMin(Number(e.target.value.replace(/\D/g, "")) || undefined)} /></Field>
            <Field label="Prix max (FCFA)"><input className={input} inputMode="numeric" value={priceMax ?? ""} onChange={(e) => setPriceMax(Number(e.target.value.replace(/\D/g, "")) || undefined)} /></Field>
          </div>
          {magazine ? <p className="text-xs text-muted">Chaque rubrique cochée est remplie jusqu’à son nombre de places dans le magazine.</p>
            : <Field label="Nombre d’annonces" hint={`${perFace(s)} par face ; réparties entre les rubriques cochées.`}><input className={input} type="number" min={1} max={200} value={count} onChange={(e) => setCount(Math.min(200, Math.max(1, Number(e.target.value) || 1)))} /></Field>}
          <Field label="Ranger les annonces par">
            <select className={input} value={groupBy} onChange={(e) => setGroupBy(e.target.value as FicheSettings["groupBy"])}>
              <option value="none">Ordre de la recherche (plusieurs quartiers : par quartier)</option><option value="quartier">Quartier</option><option value="commune">Commune</option>
            </select>
          </Field>
          {magazine ? (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-slate-50 p-2 text-sm">
              <Check label="Ajouter aussi les pages Chiffres du marché" checked={withData} onChange={setWithData} />
              {withData ? <select className={input + " !w-auto !py-1 text-xs"} value={dataCount} onChange={(e) => setDataCount(Number(e.target.value))}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} page{n > 1 ? "s" : ""}{n === 4 ? " (8 pages pliées, sans page vide)" : ""}</option>)}</select> : null}
            </div>
          ) : null}
          <Check label="Remplacer la sélection actuelle (sinon : ajouter)" checked={replace} onChange={setReplace} />
          <button type="button" onClick={run} disabled={busy} className="w-full rounded-md bg-orange-600 px-3 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? "Remplissage en cours… (quelques secondes)" : "Remplir automatiquement"}</button>
          <p className="text-xs text-muted">Seules les annonces complètes sont prises (photo, prix crédible), sans doublon. Les titres, le bandeau et le chiffre de la pastille suivent le lieu choisi ; tout reste modifiable ensuite.</p>
        </div>
      ) : null}
    </div>
  );
}

// ─── Magazine : pages « Chiffres du marché » ──────────────────────────────
function DataPanel({ s, setS }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const pages = s.magDataPages;
  const setPages = (p: DataBlock[][]) => setS({ magDataPages: p });
  const refresh = (target: DataBlock[][], zone = s.magZone) => start(async () => {
    const flat = target.flat();
    if (!flat.length) { setPages(target); return; }
    const m = await loadMarketAction(zone, flat);
    let i = 0;
    setPages(target.map((pg) => pg.map(() => m.blocks[i++])));
    setMsg(m.missing.length ? { ok: false, text: `Chiffres chargés. À compléter à la main : ${m.missing.join(", ")}.` } : { ok: true, text: "Chiffres à jour." });
  });
  const setCount = (n: number) => {
    const next = Array.from({ length: n }, (_, i) => pages[i] ?? DEFAULT_DATA_PAGES[i].map((k) => newBlock(k, s.magZone)));
    if (n > pages.length) refresh(next); else setPages(next);
  };
  const setBlock = (pi: number, id: string, p: Partial<DataBlock>) => setPages(pages.map((pg, i) => (i === pi ? pg.map((b) => (b.id === id ? { ...b, ...p } : b)) : pg)));
  const moveBlock = (pi: number, bi: number, d: number) => setPages(pages.map((pg, i) => {
    if (i !== pi) return pg; const a = [...pg]; const j = bi + d; if (j < 0 || j >= a.length) return pg; [a[bi], a[j]] = [a[j], a[bi]]; return a;
  }));
  const addBlock = (pi: number, kind: DataKind) => {
    const b = newBlock(kind, s.magZone);
    const next = pages.map((pg, i) => (i === pi ? [...pg, b] : pg));
    setOpenId(b.id);
    if (kind === "text") setPages(next); else refresh(next);
  };
  const removeBlock = (pi: number, id: string) => setPages(pages.map((pg, i) => (i === pi ? pg.filter((b) => b.id !== id) : pg)));
  const total = 4 + pages.length;

  return (
    <div className="space-y-3">
      {PLACE_LISTS}
      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold text-ink">Chiffres du marché</p>
        <p className="text-xs text-muted">Loyers, prix de vente, meublés, rendement, évolution, quartiers, terrains : des pages ajoutées après la page Location. Tout est rempli avec les chiffres Moboo.ci puis reste modifiable.</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Commune ou ville"><input className={input} list="fz-communes" value={s.magZone} onChange={(e) => setS({ magZone: e.target.value })} /></Field>
          <Field label="Pages de chiffres">
            <select className={input} value={pages.length} onChange={(e) => setCount(Number(e.target.value))}>
              {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 0 ? "Aucune" : `${n} page${n > 1 ? "s" : ""}`}</option>)}
            </select>
          </Field>
        </div>
        {s.magPrint === "a3" && total % 4 ? <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">Le magazine fait {total} pages : pour le plier, il en faut un multiple de 4. {4 - (total % 4)} page(s) de notes seront ajoutées. Choisissez 4 pages de chiffres pour un magazine de 8 pages sans page vide.</p> : null}
        {pages.length ? <button type="button" disabled={busy} onClick={() => refresh(pages)} className="w-full rounded-md bg-brand-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">{busy ? "Chargement des chiffres…" : `Actualiser tous les chiffres pour ${s.magZone || "la zone"}`}</button> : null}
        {msg ? <p className={"rounded px-2 py-1 text-xs font-semibold " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>{msg.text}</p> : null}
      </div>

      {pages.map((pg, pi) => (
        <div key={pi} className="space-y-1.5 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm font-bold text-ink">Page de chiffres {pi + 1} <span className="font-normal text-muted">(page {3 + pi} du magazine)</span></p>
          {pg.map((b, bi) => (
            <div key={b.id} className="rounded-md border border-slate-200">
              <div className="flex items-center gap-1 px-2 py-1.5">
                <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-ink" onClick={() => setOpenId(openId === b.id ? null : b.id)}>
                  {openId === b.id ? "▾" : "▸"} {b.title || kindInfo(b.kind).label} <span className="text-xs font-normal text-muted">· {kindInfo(b.kind).label}{b.rows.length || b.kind === "text" ? "" : " · à compléter"}</span>
                </button>
                <button type="button" className="rounded px-1 text-xs hover:bg-slate-100 disabled:opacity-30" disabled={bi === 0} onClick={() => moveBlock(pi, bi, -1)} aria-label="Monter">▲</button>
                <button type="button" className="rounded px-1 text-xs hover:bg-slate-100 disabled:opacity-30" disabled={bi === pg.length - 1} onClick={() => moveBlock(pi, bi, 1)} aria-label="Descendre">▼</button>
                <button type="button" className="rounded px-1 text-xs text-red-700 hover:bg-red-50" onClick={() => removeBlock(pi, b.id)} aria-label="Retirer la section">✕</button>
              </div>
              {openId === b.id ? <BlockEditor b={b} set={(p) => setBlock(pi, b.id, p)} reload={() => refresh(pages.map((x, i) => (i === pi ? x.map((y) => (y.id === b.id ? y : y)) : x)))} busy={busy} /> : null}
            </div>
          ))}
          <select className={input + " text-xs"} value="" onChange={(e) => e.target.value && addBlock(pi, e.target.value as DataKind)}>
            <option value="">+ Ajouter une section…</option>
            {DATA_KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label} — {k.hint}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

function BlockEditor({ b, set, reload, busy }: { b: DataBlock; set: (p: Partial<DataBlock>) => void; reload: () => void; busy: boolean }) {
  const setRow = (i: number, p: Partial<DataRow>) => set({ rows: b.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  const cell = input + " !px-1.5 !py-0.5 text-xs";
  return (
    <div className="space-y-1.5 border-t border-slate-100 p-2">
      <input className={cell + " font-semibold"} value={b.title} onChange={(e) => set({ title: e.target.value })} placeholder="Titre" />
      <input className={cell} value={b.sub} onChange={(e) => set({ sub: e.target.value })} placeholder="Sous-titre" />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {b.kind !== "text" ? (
          <select className={cell + " !w-auto"} value={b.look} onChange={(e) => set({ look: e.target.value as DataBlock["look"] })}>
            <option value="bars">Barres</option><option value="table">Tableau</option><option value="kpis">Grands chiffres</option>
          </select>
        ) : null}
        <label className="flex items-center gap-1"><input type="checkbox" checked={b.wide} onChange={(e) => set({ wide: e.target.checked })} />Pleine largeur</label>
        {b.kind === "invest" ? <label className="flex items-center gap-1">Occupation <input type="number" min={10} max={100} className={cell + " !w-14"} value={b.param ?? 50} onChange={(e) => set({ param: Number(e.target.value) })} /> %</label> : null}
        {b.kind !== "text" ? <button type="button" disabled={busy} onClick={reload} className="ml-auto font-semibold text-brand-700 hover:underline disabled:opacity-50">Recalculer</button> : null}
      </div>
      {b.kind === "text" || !b.rows.length ? <textarea className={cell + " min-h-[70px]"} value={b.text} onChange={(e) => set({ text: e.target.value })} placeholder={b.kind === "text" ? "Votre texte" : "Texte (facultatif, affiché s’il n’y a pas de chiffres)"} /> : null}
      {b.kind !== "text" ? (
        <div className="space-y-1">
          <div className="grid grid-cols-[1fr_1fr_20px] gap-1 text-[10px] font-semibold uppercase text-slate-500"><span>Libellé / détail</span><span>Valeur / fourchette</span><span /></div>
          {b.rows.map((r, i) => (
            <div key={i} className={"grid grid-cols-[1fr_1fr_20px] gap-1 rounded p-0.5 " + (r.hl ? "bg-orange-50" : "")}>
              <div className="space-y-0.5"><input className={cell} value={r.label} onChange={(e) => setRow(i, { label: e.target.value })} /><input className={cell} value={r.note} placeholder="détail" onChange={(e) => setRow(i, { note: e.target.value })} /></div>
              <div className="space-y-0.5"><input className={cell + " font-semibold"} value={r.value} onChange={(e) => setRow(i, { value: e.target.value })} /><input className={cell} value={r.range} placeholder="fourchette" onChange={(e) => setRow(i, { range: e.target.value })} /></div>
              <div className="flex flex-col items-center gap-0.5">
                <button type="button" title="Mettre en avant" className={"text-xs " + (r.hl ? "text-orange-600" : "text-slate-400")} onClick={() => setRow(i, { hl: !r.hl })}>★</button>
                <button type="button" className="text-xs text-red-700" onClick={() => set({ rows: b.rows.filter((_, j) => j !== i) })} aria-label="Retirer la ligne">✕</button>
              </div>
            </div>
          ))}
          <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => set({ rows: [...b.rows, { label: "", value: "", range: "", note: "" }] })}>+ Ajouter une ligne</button>
        </div>
      ) : null}
      <input className={cell} value={b.source} onChange={(e) => set({ source: e.target.value })} placeholder="Source (bas de section)" />
    </div>
  );
}

// ─── Magazine : places par rubrique ───────────────────────────────────────
function MagCounts({ items }: { items: FicheItem[] }) {
  const b = magBuckets(items);
  return (
    <div className="mb-2 grid grid-cols-2 gap-1 text-[11px]">
      {(Object.keys(MAG_SLOTS) as MagRubric[]).map((k) => {
        const n = b[k].cover.length + b[k].inner.length, cap = magCapacity(k);
        return <span key={k} className={"rounded px-1.5 py-0.5 " + (n >= cap ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>{MAG_SLOTS[k].label} : <b>{n}/{cap}</b>{b[k].extra ? ` (+${b[k].extra} en trop)` : ""}</span>;
      })}
      <span className="col-span-2 text-muted">Les premières annonces de chaque rubrique vont « à la une » en couverture (location, meublés, espaces).</span>
    </div>
  );
}

// ─── Magazine : mise en page ──────────────────────────────────────────────
function MagLayoutPanel({ s, setS, items, base, origin }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void; items: FicheItem[]; base: string; origin: string }) {
  const setSec = (k: MagRubric, p: Partial<FicheSettings["magSections"][MagRubric]>) => setS({ magSections: { ...s.magSections, [k]: { ...s.magSections[k], ...p } } });
  const setAd = (i: number, p: Partial<MagAd>) => setS({ magAds: s.magAds.map((a, j) => (j === i ? { ...a, ...p } : a)) });
  const setCover = (i: number, v: string) => { const c = [...s.magCover]; c[i] = v; setS({ magCover: c }); };
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold text-ink">Style</p>
        {MAG_THEMES.map((t) => (
          <label key={t.key} className={"flex cursor-pointer gap-2 rounded-md border p-2 text-sm " + (s.magTheme === t.key ? "border-brand-600 bg-brand-50" : "border-slate-200")}>
            <input type="radio" checked={s.magTheme === t.key} onChange={() => setS({ magTheme: t.key })} />
            <span><b>{t.label}</b><span className="block text-xs text-muted">{t.hint}</span></span>
          </label>
        ))}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Taille d’une page">
            <select className={input} value={s.magPage} onChange={(e) => setS({ magPage: e.target.value as FicheSettings["magPage"] })}>
              <option value="A4">A4 (feuille A3 pliée)</option><option value="tabloid">Tabloïd, format journal (28 × 43 cm)</option>
            </select>
          </Field>
          <Field label="PDF">
            <select className={input} value={s.magPrint} onChange={(e) => setS({ magPrint: e.target.value as FicheSettings["magPrint"] })}>
              <option value="a3">Feuille à plier (pour l’imprimeur)</option><option value="a4">Page par page</option>
            </select>
          </Field>
        </div>
        <p className="text-xs text-muted">Feuille à plier : recto = pages 4 et 1, verso = pages 2 et 3. Imprimer en recto-verso « bord court », puis plier en deux.</p>
        <Check label="Numéro sur chaque annonce" checked={s.showNumber} onChange={(v) => setS({ showNumber: v })} />
        <GroupBySelect s={s} setS={setS} />
      </div>

      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold text-ink">Rubriques</p>
        {(Object.keys(MAG_SLOTS) as MagRubric[]).map((k) => (
          <div key={k} className="rounded-md border border-slate-200 p-2">
            <Check label={`${MAG_SLOTS[k].label} (${magCapacity(k)} places)`} checked={s.magSections[k].on} onChange={(v) => setSec(k, { on: v })} />
            {s.magSections[k].on ? (
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <input className={input + " !py-1 text-xs"} value={s.magSections[k].title} onChange={(e) => setSec(k, { title: e.target.value })} aria-label="Titre de la rubrique" />
                <input className={input + " !py-1 text-xs"} value={s.magSections[k].sub} onChange={(e) => setSec(k, { sub: e.target.value })} aria-label="Sous-titre" placeholder="Sous-titre" />
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-bold text-ink">Images de la couverture</p>
        {[0, 1, 2].map((i) => {
          const v = s.magCover[i] ?? "";
          const isItem = items.some((x) => x.key === v);
          return (
            <div key={i} className="space-y-1">
              <Field label={i === 0 ? "Grande image" : `Image ${i + 1}`}>
                <select className={input} value={isItem || !v ? v : "__url"} onChange={(e) => setCover(i, e.target.value === "__url" ? "https://" : e.target.value)}>
                  <option value="">Automatique</option>
                  {items.map((x) => <option key={x.key} value={x.key}>{x.title} · {x.zone}</option>)}
                  <option value="__url">Autre image (envoyer ou coller une adresse)</option>
                </select>
              </Field>
              {v && !isItem ? <ImageInput value={v} onChange={(u) => setCover(i, u)} /> : null}
            </div>
          );
        })}
        <Check label="Pastille chiffre (ex. « 300+ biens à louer »)" checked={s.magShowStamp} onChange={(v) => setS({ magShowStamp: v })} />
      </div>

      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <Check label="Emplacements publicitaires (dernière page)" checked={s.magShowAds} onChange={(v) => setS({ magShowAds: v })} />
        {s.magShowAds ? s.magAds.map((a, i) => (
          <div key={i} className="space-y-1.5 rounded-md border border-slate-200 p-2">
            <p className="text-xs font-bold text-slate-600">{i === 0 ? "Publicité ½ page" : `Publicité ¼ page n°${i}`}</p>
            <ImageInput value={a.image} onChange={(u) => setAd(i, { image: u })} label="Visuel de l’annonceur (sinon texte)" />
            {!a.image ? <>
              <input className={input + " !py-1 text-xs"} value={a.title} onChange={(e) => setAd(i, { title: e.target.value })} placeholder="Titre" />
              <input className={input + " !py-1 text-xs"} value={a.text} onChange={(e) => setAd(i, { text: e.target.value })} placeholder="Texte" />
            </> : null}
            <input className={input + " !py-1 text-xs"} value={a.url} onChange={(e) => setAd(i, { url: e.target.value })} placeholder="Lien du QR (facultatif) : https://…" />
          </div>
        )) : null}
        <Check label="Encadrés « Comment ça marche » et application" checked={s.magShowInfo} onChange={(v) => setS({ magShowInfo: v })} />
      </div>

      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <Field label="Adresse des QR codes" hint={`Vide : ${origin} (adresse actuelle du site). Mettez https://moboo.ci une fois le domaine passé sur le nouveau site.`}>
          <input className={input} value={s.siteBase} placeholder={origin} onChange={(e) => setS({ siteBase: e.target.value })} />
        </Field>
        <p className="break-all text-xs text-muted">Exemple de lien : {base}/annonce/…</p>
      </div>
    </div>
  );
}

/** Image : envoi d'un fichier (hébergé par Moboo) ou adresse https collée. */
function ImageInput({ value, onChange, label }: { value: string; onChange: (u: string) => void; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const r = await uploadDocImageAction(await fileToDataUri(file, 2000));
      if (r.ok && r.url) onChange(r.url); else setErr(r.error ?? "Envoi impossible.");
    } catch { setErr("Image illisible."); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-1 text-xs">
      {label ? <p className="font-semibold text-slate-600">{label}</p> : null}
      <div className="flex items-center gap-1.5">
        {value && value !== "https://" ? <img src={value} alt="" className="h-9 w-12 flex-none rounded object-cover" /> : null}
        <input className={input + " !py-1 text-xs"} value={value} placeholder="https://…" onChange={(e) => onChange(e.target.value)} />
        <label className={btn + " !px-2 !py-1 cursor-pointer whitespace-nowrap text-xs"}>{busy ? "…" : "Envoyer"}<input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} /></label>
        {value ? <button type="button" className="text-red-700" onClick={() => onChange("")} aria-label="Retirer l’image">✕</button> : null}
      </div>
      {err ? <p className="text-red-700">{err}</p> : null}
    </div>
  );
}

// ─── Mise en page ─────────────────────────────────────────────────────────
/** La liste se lit sur une colonne ; en revenant aux cartes, on reprend la grille du format. */
function designChange(s: FicheSettings, design: FicheSettings["design"]): Partial<FicheSettings> {
  if (design === "liste") return { design, cols: 1, rows: Math.min(12, s.cols * s.rows) };
  if (s.design === "liste") { const p = s.paper === "custom" ? PAPERS.A4 : PAPERS[s.paper]; return { design, cols: p.cols, rows: p.rows }; }
  return { design };
}
function LayoutPanel({ s, setS, qrPrinted, base, origin }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void; qrPrinted: number; base: string; origin: string }) {
  const setPaper = (paper: PaperKey) => {
    const p = paper === "custom" ? null : PAPERS[paper];
    setS(p ? { paper, cols: p.cols, rows: p.rows } : { paper });
  };
  const small = qrPrinted < 15;
  return (
    <div className="space-y-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-bold text-ink">Modèle</p>
      <div className="grid gap-1.5">
        {DESIGNS.map((d) => (
          <label key={d.key} className={"flex cursor-pointer gap-2 rounded-md border p-2 text-sm " + (s.design === d.key ? "border-brand-600 bg-brand-50" : "border-slate-200")}>
            <input type="radio" checked={s.design === d.key} onChange={() => setS(designChange(s, d.key))} />
            <span><b>{d.label}</b><span className="block text-xs text-muted">{d.hint}</span></span>
          </label>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Format de feuille">
          <select className={input} value={s.paper} onChange={(e) => setPaper(e.target.value as PaperKey)}>
            {Object.entries(PAPERS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
            <option value="custom">Sur mesure…</option>
          </select>
        </Field>
        <Field label="Orientation">
          <select className={input} value={s.orientation} onChange={(e) => setS({ orientation: e.target.value as FicheSettings["orientation"] })}><option value="portrait">Portrait</option><option value="landscape">Paysage</option></select>
        </Field>
        {s.paper === "custom" ? <>
          <Field label="Largeur (mm)"><input className={input} type="number" min={50} max={1200} value={s.customW} onChange={(e) => setS({ customW: Number(e.target.value) })} /></Field>
          <Field label="Hauteur (mm)"><input className={input} type="number" min={50} max={1200} value={s.customH} onChange={(e) => setS({ customH: Number(e.target.value) })} /></Field>
        </> : null}
        <Field label="Colonnes"><input className={input} type="number" min={1} max={6} value={s.cols} onChange={(e) => setS({ cols: Math.min(6, Math.max(1, Number(e.target.value) || 1)) })} /></Field>
        <Field label="Lignes"><input className={input} type="number" min={1} max={12} value={s.rows} onChange={(e) => setS({ rows: Math.min(12, Math.max(1, Number(e.target.value) || 1)) })} /></Field>
      </div>
      <p className="text-xs text-muted">{s.cols * s.rows} annonces par face. Les faces suivantes sont créées toutes seules : 2 faces = un recto-verso, plus = un petit magazine.</p>
      <Field label="Taille des QR codes des biens" hint="Automatique : le plus grand possible dans la carte.">
        <select className={input} value={s.qrMm} onChange={(e) => setS({ qrMm: Number(e.target.value) })}>
          <option value={0}>Automatique</option>{[15, 18, 20, 22, 25, 30].map((n) => <option key={n} value={n}>{n} mm</option>)}
        </select>
      </Field>
      <p className={"rounded px-2 py-1 text-xs font-semibold " + (small ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")}>
        QR imprimés : {qrPrinted.toFixed(0)} mm. {small ? "Trop petit : moins de 15 mm se lit mal. Réduisez le nombre d’annonces par face ou prenez une feuille plus grande." : "Bonne taille pour la lecture au téléphone."}
      </p>
      <div className="grid gap-1.5">
        <Check label="Cadre orange autour des annonces" checked={s.frame} onChange={(v) => setS({ frame: v })} />
        <Check label="Étiquette « À louer / À vendre / Meublé »" checked={s.showTag} onChange={(v) => setS({ showTag: v })} />
        <Check label="Numéro de chaque annonce" checked={s.showNumber} onChange={(v) => setS({ showNumber: v })} />
        <Check label="Référence du bien" checked={s.showRef} onChange={(v) => setS({ showRef: v })} />
        <GroupBySelect s={s} setS={setS} />
      </div>
      <Field label="Adresse des QR codes" hint={`Vide : ${origin} (adresse actuelle du site). Mettez https://moboo.ci une fois le domaine passé sur le nouveau site.`}>
        <input className={input} value={s.siteBase} placeholder={origin} onChange={(e) => setS({ siteBase: e.target.value })} />
      </Field>
      <p className="break-all text-xs text-muted">Exemple de lien : {base}/annonce/…</p>
    </div>
  );
}

// ─── Textes ───────────────────────────────────────────────────────────────
function TextsPanel({ s, setS, meta, setM, faces: n }: { s: FicheSettings; setS: (p: Partial<FicheSettings>) => void; meta: { edition: number; editionDate: string }; setM: (p: Partial<{ edition: number; editionDate: string }>) => void; faces: number }) {
  return (
    <div className="space-y-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
      {s.mode === "magazine" ? <>
        <p className="text-sm font-bold text-ink">Couverture</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Petit titre"><input className={input} value={s.magKicker} onChange={(e) => setS({ magKicker: e.target.value })} /></Field>
          <Field label="Grand titre"><input className={input} value={s.magTitle} onChange={(e) => setS({ magTitle: e.target.value })} /></Field>
        </div>
        <Field label="Accroche"><input className={input} value={s.magTagline} onChange={(e) => setS({ magTagline: e.target.value })} /></Field>
        <Field label="Accroche en gras"><input className={input} value={s.magTaglineBold} onChange={(e) => setS({ magTaglineBold: e.target.value })} /></Field>
        <div className="grid grid-cols-[90px_1fr] gap-2">
          <Field label="Pastille"><input className={input} value={s.magStampValue} onChange={(e) => setS({ magStampValue: e.target.value })} /></Field>
          <Field label="Texte de la pastille"><input className={input} value={s.magStampText} onChange={(e) => setS({ magStampText: e.target.value })} /></Field>
        </div>
        <Field label="Bandeau des pages intérieures"><input className={input} value={s.magBand} onChange={(e) => setS({ magBand: e.target.value })} /></Field>
        <Field label="Contact en dernière page" hint="Téléphone ou WhatsApp de Moboo ; vide = masqué."><input className={input} value={s.magContact} placeholder="WhatsApp : …" onChange={(e) => setS({ magContact: e.target.value })} /></Field>
      </> : <Field label="Titre de chaque face"><input className={input} value={s.title} onChange={(e) => setS({ title: e.target.value })} /></Field>}
      {n > 1 && s.mode !== "magazine" ? (
        <details className="text-sm"><summary className="cursor-pointer font-semibold text-slate-700">Un titre différent par face</summary>
          <div className="mt-2 space-y-1.5">
            {Array.from({ length: n }, (_, i) => (
              <input key={i} className={input} placeholder={`Face ${i + 1} : ${s.title}`} value={s.pageTitles[i] ?? ""}
                onChange={(e) => { const t = [...s.pageTitles]; t[i] = e.target.value; setS({ pageTitles: t }); }} />
            ))}
          </div>
        </details>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Édition n°"><input className={input} type="number" min={1} value={meta.edition} onChange={(e) => setM({ edition: Math.max(1, Number(e.target.value) || 1) })} /></Field>
        <Field label="Date de sortie"><input className={input} value={meta.editionDate} placeholder="1er décembre 2026" onChange={(e) => setM({ editionDate: e.target.value })} /></Field>
      </div>
      <Field label="Ligne d’édition" hint="{edition} et {date} sont remplacés."><input className={input} value={s.editionLine} onChange={(e) => setS({ editionLine: e.target.value })} /></Field>
      <Check label="Afficher Recto / Verso (ou Page n)" checked={s.showSide} onChange={(v) => setS({ showSide: v })} />
      <p className="pt-1 text-sm font-bold text-ink">QR « Scannez » en haut à droite</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Titre"><input className={input} value={s.scanTitle} onChange={(e) => setS({ scanTitle: e.target.value })} /></Field>
        <Field label="Texte"><input className={input} value={s.scanText} onChange={(e) => setS({ scanText: e.target.value })} /></Field>
      </div>
      <Field label="Lien du QR" hint="Vide : toutes les annonces du site."><input className={input} value={s.scanUrl} placeholder="https://…" onChange={(e) => setS({ scanUrl: e.target.value })} /></Field>
      <p className="pt-1 text-sm font-bold text-ink">Pied de page</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Site"><input className={input} value={s.footerSite} onChange={(e) => setS({ footerSite: e.target.value })} /></Field>
        <Field label="Signature"><input className={input} value={s.footerPowered} onChange={(e) => setS({ footerPowered: e.target.value })} /></Field>
      </div>
      <Field label="Phrase du milieu"><input className={input} value={s.footerHint} onChange={(e) => setS({ footerHint: e.target.value })} /></Field>
    </div>
  );
}
