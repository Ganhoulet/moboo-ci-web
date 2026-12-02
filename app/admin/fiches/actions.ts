"use server";

import { revalidatePath } from "next/cache";
import { API_URL } from "@/lib/api";
import { authedFetch } from "@/lib/server-api";
import { cleanTitle, communeOf, FICHE_TEMPLATE, newFicheData, readFiche, zoneOf, type AutoCriteria, type FicheData, type FicheItem, type FicheTx } from "@/lib/fiches/fiche";
import type { DocRow } from "@/lib/documents/types";

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";
const BASE = "/site/admin/documents";

export interface FicheRow { id: string; title: string; edition: number; editionDate: string; status: string; updatedAt: string; format: string }
export interface FicheDoc { id: string; title: string; edition: number; editionDate: string; status: string; data: FicheData }

/** Éditions de fiches enregistrées (documents imprimables du modèle « fiches-annonces »). */
export async function listFiches(): Promise<FicheRow[] | null> {
  const r = await authedFetch(BASE, { method: "GET" });
  if (!r.ok) return null;
  return (r.data.items as DocRow[]).filter((d) => d.template === FICHE_TEMPLATE)
    .map((d) => ({ id: d.id, title: d.title, edition: d.edition, editionDate: d.editionDate, status: d.status, updatedAt: d.updatedAt, format: d.format }));
}

export async function getFiche(id: string): Promise<FicheDoc | null> {
  const r = await authedFetch(`${BASE}/${encodeURIComponent(id)}`, { method: "GET" });
  if (!r.ok || r.data?.template !== FICHE_TEMPLATE) return null;
  return { id: r.data.id, title: r.data.title, edition: r.data.edition, editionDate: r.data.editionDate ?? "", status: r.data.status, data: readFiche(r.data.data) };
}

export async function createFicheAction(): Promise<{ ok: boolean; id?: string; error?: string }> {
  const date = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
  const body = { title: "Fiche annonces à louer", kind: "autre", format: "A4", edition: 1, editionDate: date, status: "draft", template: FICHE_TEMPLATE, data: newFicheData() };
  const r = await authedFetch(BASE, { method: "POST", body: JSON.stringify(body) });
  if (r.ok) revalidatePath("/admin/fiches");
  return r.ok ? { ok: true, id: r.data.id } : { ok: false, error: err(r.data) };
}

export async function saveFicheAction(id: string, meta: { title: string; edition: number; editionDate: string; status: string }, data: FicheData): Promise<{ ok: boolean; error?: string }> {
  const format = ["A4", "A5"].includes(data.settings.paper) ? data.settings.paper : "A4";
  const r = await authedFetch(`${BASE}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ ...meta, format, data }) });
  if (r.ok) revalidatePath("/admin/fiches");
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

// ─── Recherche d'annonces ──────────────────────────────────────────────────
export interface FicheSearch { tx: FicheTx; type?: string; city?: string; commune?: string; quartiers?: string[]; q?: string; priceMin?: number; priceMax?: number; page?: number; complete?: boolean }
export interface FicheSearchResult { items: FicheItem[]; total: number; page: number; pages: number; dropped: number }

async function apiGet(path: string): Promise<any> {
  const r = await fetch(`${API_URL}${path}`, { cache: "no-store", headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

/** Prix plausible pour une annonce imprimée (les vieilles annonces importées ont des prix 0 ou fantaisistes). */
function plausible(tx: FicheTx, price: number, unit: string) {
  if (!price) return false;
  if (tx === "sale" || tx === "terrain") return price >= 1_000_000;
  if (tx === "event") return price >= 5_000 && price <= 20_000_000;
  if (tx === "furnished" || unit === "/ nuit") return price >= 5_000 && price <= 1_000_000;
  return price >= 20_000 && price <= 10_000_000;
}

const PER = 50;

/** Zone affichée et commune ; « Abidjan » seul est remplacé par la commune trouvée dans le titre. */
function place(zoneFields: (string | null)[], all: (string | null)[]) {
  const commune = communeOf(all);
  const zone = zoneOf(zoneFields);
  return { commune, zone: zone === "Abidjan" && commune !== "Abidjan" ? commune : zone };
}

const norm = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Une page brute de l'API pour une offre, avec le texte de lieu de chaque bien (pour filtrer par ville, commune, quartier). */
async function fetchPage(f: FicheSearch, page: number): Promise<{ raw: FicheItem[]; hay: Map<string, string>; total: number }> {
  const q = new URLSearchParams({ perPage: String(PER), page: String(page) });
  const words = [f.commune || f.city, f.q].map((x) => x?.trim()).filter(Boolean).join(" ");
  if (words) q.set("q", words);
  if (f.priceMax) q.set("priceMax", String(f.priceMax));
  const hay = new Map<string, string>();
  const keep = (it: FicheItem, ...txt: unknown[]) => { hay.set(it.key, norm(txt.join(" "))); return it; };
  if (f.tx === "furnished") {
    const d = await apiGet(`/marketplace/residences?${q}`);
    const raw = (d.items ?? []).map((r: any) => keep({
      key: `residence:${r.id}`, src: "residence", id: r.id, tx: "furnished", title: cleanTitle(r.name),
      ...place([r.quartier, r.commune, r.city], [r.commune, r.quartier, r.city, r.name]),
      price: Number(r.minNightlyPrice) || 0, unit: "/ nuit", image: r.photos?.[0] ?? "", path: `/residence/${r.id}`,
    }, r.name, r.quartier, r.commune, r.city, r.address));
    return { raw, hay, total: d.total ?? 0 };
  }
  if (f.tx === "event") {
    const d = await apiGet(`/marketplace/espaces?${q}`);
    const raw = (d.items ?? []).map((e: any) => {
      const prices = (Array.isArray(e.tarifs) ? e.tarifs : []).map((t: any) => Number(t?.prix) || 0).filter((n: number) => n > 0);
      const quartier = e.quartier && e.quartier !== "None" ? e.quartier : null;
      return keep({
        key: `espace:${e.id}`, src: "espace", id: e.id, tx: "event", title: cleanTitle(e.nom),
        ...place([quartier, e.commune], [e.commune, quartier, e.nom]),
        price: prices.length ? Math.min(...prices) : 0, unit: "/ jour", image: e.photoPrincipaleUrl ?? e.photos?.[0] ?? "",
        path: `/espace/${e.slug || e.id}`, cap: Number(e.capaciteMax) || null,
      }, e.nom, quartier, e.commune, e.ville, e.city, e.adresse);
    });
    return { raw, hay, total: d.total ?? 0 };
  }
  // Terrains : annonces de vente de type « terrain » ; la vente simple les écarte.
  q.set("transaction", f.tx === "terrain" ? "sale" : f.tx);
  if (f.tx === "terrain") q.set("propertyType", "terrain");
  else if (f.type) q.set("propertyType", f.type);
  if (f.tx === "sale" && !f.type) q.set("excludeTypes", "terrain");
  if (f.priceMin) q.set("priceMin", String(f.priceMin));
  const d = await apiGet(`/marketplace/properties?${q}`);
  const raw = (d.items ?? []).map((l: any) => keep({
    key: `listing:${l.id}`, src: "listing", id: l.id,
    tx: f.tx === "terrain" || l.propertyType === "terrain" ? "terrain" : l.listingKind === "furnished" || l.priceUnit === "night" ? "furnished" : f.tx,
    title: cleanTitle(l.title), ...place([l.quartier, l.commune, l.city], [l.commune, l.quartier, l.city, l.title]),
    price: Number(l.price) || 0, unit: l.priceUnit === "night" ? "/ nuit" : f.tx === "rent" ? "/ mois" : "", image: l.photos?.[0] ?? "", path: `/annonce/${l.id}`,
  }, l.title, l.quartier, l.commune, l.city));
  return { raw, hay, total: d.total ?? 0 };
}

/** Le bien est-il dans la ville, la commune et (au moins un des) quartiers demandés ? */
function inPlace(f: FicheSearch, it: FicheItem, hay: string) {
  if (f.commune && !(it.commune === f.commune || hay.includes(norm(f.commune)))) return false;
  if (f.city && !f.commune && !hay.includes(norm(f.city))) return false;
  const qs = (f.quartiers ?? []).map(norm).filter(Boolean);
  return !qs.length || qs.some((x) => hay.includes(x));
}

/** Annonces publiées (location, vente, terrains), résidences meublées ou espaces événementiels, filtrées pour la fiche. */
export async function searchFicheListingsAction(f: FicheSearch): Promise<FicheSearchResult> {
  const page = Math.max(1, f.page ?? 1);
  let r: Awaited<ReturnType<typeof fetchPage>>;
  try { r = await fetchPage(f, page); } catch { return { items: [], total: 0, page, pages: 0, dropped: 0 }; }
  const items = f.complete === false ? r.raw : r.raw.filter((x) => !!x.image && plausible(x.tx, x.price, x.unit));
  // Doublons : le même bien publié plusieurs fois (même photo, ou même titre et même prix).
  const seen = new Set<string>();
  const unique = (x: FicheItem) => { const a = `i:${x.image}`, b = `t:${x.title.toLowerCase()}|${x.price}`; if (seen.has(a) || seen.has(b)) return false; seen.add(a); seen.add(b); return true; };
  // Lieu demandé ; location : les meublés loués à la nuit relèvent de « Résidences meublées ».
  const kept = items.filter((x) => inPlace(f, x, r.hay.get(x.key) ?? "") && x.tx === f.tx && unique(x));
  return { items: kept, total: r.total, page, pages: Math.ceil(r.total / PER), dropped: r.raw.length - kept.length };
}

// ─── Remplissage automatique ───────────────────────────────────────────────
export interface AutoFill {
  city?: string; commune?: string; quartiers?: string[]; types?: string[]; priceMin?: number; priceMax?: number;
  /** Rubriques et nombre d'annonces voulu pour chacune. */
  want: Partial<Record<FicheTx, number>>;
  /** Annonces déjà présentes (non reprises). */
  exclude?: string[];
}
export interface AutoFillResult { items: FicheItem[]; got: Partial<Record<FicheTx, number>>; totals: Partial<Record<FicheTx, number>> }

/**
 * Remplit chaque rubrique jusqu'au nombre voulu avec les annonces complètes du
 * lieu choisi (plusieurs types de bien : on les alterne), sans doublon.
 */
export async function autoFillAction(a: AutoFill): Promise<AutoFillResult> {
  const out: FicheItem[] = [];
  const got: Partial<Record<FicheTx, number>> = {};
  const totals: Partial<Record<FicheTx, number>> = {};
  const images = new Set<string>(), titles = new Set<string>(), keys = new Set(a.exclude ?? []);
  const MAX_PAGES = 8;
  for (const [tx, n] of Object.entries(a.want) as [FicheTx, number][]) {
    if (!n || n <= 0) continue;
    const types = (tx === "rent" || tx === "sale") && a.types?.length ? a.types : [undefined];
    const lists: FicheItem[][] = [];
    for (const type of types) {
      const f: FicheSearch = { tx, type, city: a.city, commune: a.commune, quartiers: a.quartiers, priceMin: a.priceMin, priceMax: a.priceMax, complete: true };
      const list: FicheItem[] = [];
      for (let p = 1; p <= MAX_PAGES && list.length < n; p++) {
        const r = await searchFicheListingsAction({ ...f, page: p });
        if (p === 1) totals[tx] = (totals[tx] ?? 0) + r.total;
        list.push(...r.items);
        if (p >= r.pages) break;
      }
      lists.push(list);
    }
    // Types alternés (appartement, villa, studio…) pour une page variée.
    const picked: FicheItem[] = [];
    for (let i = 0; picked.length < n && lists.some((l) => i < l.length); i++) {
      for (const l of lists) {
        const x = l[i];
        if (!x || picked.length >= n) continue;
        const t = `${x.title.toLowerCase()}|${x.price}`;
        if (keys.has(x.key) || images.has(x.image) || titles.has(t)) continue;
        keys.add(x.key); images.add(x.image); titles.add(t);
        // Quartier demandé trouvé dans le titre : affiché devant la commune (« Niangon, Yopougon »).
        const qd = (a.quartiers ?? []).find((qq) => norm(`${x.title} ${x.zone}`).includes(norm(qq)));
        picked.push(qd && !norm(x.zone).includes(norm(qd)) ? { ...x, zone: `${qd.charAt(0).toUpperCase()}${qd.slice(1)}, ${x.zone}` } : x);
      }
    }
    got[tx] = picked.length;
    out.push(...picked);
  }
  return { items: out, got, totals };
}

// ─── Mise à jour d'une édition avant impression ────────────────────────────
export interface RefreshReport { checked: number; gone: string[]; priceChanged: string[]; replaced: number; notReplaced: number }

/** L'annonce est-elle toujours publiée ? Renvoie son prix du jour, ou null si elle a disparu (ou est louée / vendue). */
async function liveState(it: FicheItem): Promise<{ price: number; image: string } | null | "error"> {
  const path = it.src === "residence" ? `/marketplace/residences/${encodeURIComponent(it.id)}`
    : it.src === "espace" ? `/marketplace/espaces/${encodeURIComponent(it.path.replace(/^\/espace\//, "") || it.id)}`
      : `/marketplace/properties/${encodeURIComponent(it.id)}`;
  try {
    const r = await fetch(`${API_URL}${path}`, { cache: "no-store", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (r.status === 404 || r.status === 410) return null;
    if (!r.ok) return "error";
    const d = await r.json();
    if (/lou[ée]|vendu|indisponible|retir/i.test(String(d.statusLabel ?? ""))) return null;
    const photo = (Array.isArray(d.photos) ? d.photos[0] : null) || d.photoPrincipaleUrl || "";
    const image = typeof photo === "string" && /^https:\/\//.test(photo) ? photo : it.image;
    if (it.src === "residence") return { price: Number(d.minNightlyPrice) || it.price, image };
    if (it.src === "espace") {
      const prices = (Array.isArray(d.tarifs) ? d.tarifs : []).map((t: any) => Number(t?.prix) || 0).filter((n: number) => n > 0);
      return { price: prices.length ? Math.min(...prices) : it.price, image: d.photoPrincipaleUrl || image };
    }
    return { price: Number(d.price) || it.price, image };
  } catch { return "error"; }
}

/**
 * Vérifie chaque annonce de l'édition : prix du jour, annonces disparues
 * (remplacées avec les critères du dernier remplissage automatique, même rubrique).
 */
export async function refreshEditionAction(items: FicheItem[], criteria: AutoCriteria | null): Promise<{ items: FicheItem[]; report: RefreshReport }> {
  const out = [...items];
  const gone: number[] = [];
  const priceChanged: string[] = [];
  for (let i = 0; i < items.length; i += 8) {
    const states = await Promise.all(items.slice(i, i + 8).map(liveState));
    states.forEach((st, j) => {
      const k = i + j;
      if (st === "error") return;
      if (st === null) { gone.push(k); return; }
      if (st.price && st.price !== items[k].price) priceChanged.push(items[k].title);
      // Prix et photo principale du jour.
      if (st.price !== items[k].price || st.image !== items[k].image) out[k] = { ...items[k], price: st.price || items[k].price, image: st.image || items[k].image };
    });
  }
  let replaced = 0;
  if (gone.length && criteria) {
    const want: Partial<Record<FicheTx, number>> = {};
    for (const k of gone) want[items[k].tx] = (want[items[k].tx] ?? 0) + 1;
    const r = await autoFillAction({ city: criteria.city, commune: criteria.commune, quartiers: criteria.quartiers, types: criteria.types, priceMin: criteria.priceMin, priceMax: criteria.priceMax, want, exclude: items.map((x) => x.key) });
    const pool = [...r.items];
    for (const k of gone) {
      const n = pool.findIndex((x) => x.tx === items[k].tx);
      if (n >= 0) { out[k] = pool.splice(n, 1)[0]; replaced++; }
    }
  }
  const goneTitles = gone.map((k) => items[k].title);
  // Annonces disparues sans remplaçant : retirées de l'édition.
  const drop = new Set(gone.filter((k) => out[k].key === items[k].key));
  const final = out.filter((_, k) => !drop.has(k));
  return { items: final, report: { checked: items.length, gone: goneTitles, priceChanged, replaced, notReplaced: gone.length - replaced } };
}
