// Bas des pages SEO « catégorie × lieu » : pastilles de liens, chiffres du
// jour, FAQ et texte en trois parties (back-office › Pages SEO › une page).
// Les chiffres du texte sont des cases ({annonces}, {prix_median}…) remplies
// ici à l'affichage : le texte reste juste quand les annonces changent.
import { API_URL } from "./api";
import { relayHeaders } from "./relay";
import { SEO_TAG } from "./seo";
import { tidyTitle } from "./title-tidy";

export interface BottomChip { href: string; label: string; count: number | null }
export interface BottomPart { title: string; text: string }
export interface SeoBottom {
  label: string;
  zone: { slug: string; name: string; city: string; level: string } | null;
  count: number; median: number | null; p25: number | null; p75: number | null; unit: "month" | "night" | null;
  /** Meublés : prix le plus bas à la nuit (indice des prix de la nuitée). */
  min?: number | null;
  chips: { same: { title: string; items: BottomChip[] }; zones: { title: string; items: BottomChip[] }; cities: { title: string; items: BottomChip[] } } | null;
  faq: { q: string; a: string }[];
  text: { parts: BottomPart[]; autoMeta: boolean } | null;
}

export async function getSeoBottom(slug: string): Promise<SeoBottom | null> {
  try {
    const r = await fetch(`${API_URL}/site/seo/bottom?slug=${encodeURIComponent(slug)}`, {
      next: { revalidate: 300, tags: [SEO_TAG] }, headers: { Accept: "application/json", ...relayHeaders(false) }, signal: AbortSignal.timeout(6000),
    });
    return r.ok ? ((await r.json()) as SeoBottom) : null;
  } catch {
    return null;
  }
}

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const num = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/[   ]/g, " ");
export const fcfaText = (n: number) => `${num(n)} FCFA`;

export type Values = Record<"annonces" | "prix_median" | "prix_bas" | "prix_haut" | "mois", string | null>;

/** Valeurs des cases ; `total` : annonces trouvées par la page (sinon le compte de l'API). */
export function bottomValues(b: Pick<SeoBottom, "count" | "median" | "p25" | "p75">, total?: number, now = new Date()): Values {
  const count = total && total > 0 ? total : b.count;
  const range = b.p25 && b.p75 && b.p25 < b.p75;
  return {
    annonces: count > 0 ? num(count) : null,
    prix_median: b.median ? fcfaText(b.median) : null,
    prix_bas: range ? fcfaText(b.p25!) : null,
    prix_haut: range ? fcfaText(b.p75!) : null,
    mois: `${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
  };
}

const KEY = /\{(annonces|prix_median|prix_bas|prix_haut|mois)\}/g;

/** Remplit les cases d'un paragraphe ; une phrase dont une case n'a pas de valeur est retirée. */
export function fillText(text: string, v: Values): string {
  const sentences = text.split(/(?<=[.!?…])\s+/);
  return sentences
    .filter((s) => [...s.matchAll(KEY)].every((m) => v[m[1] as keyof Values] != null))
    .map((s) => s.replace(KEY, (_, k: keyof Values) => v[k] ?? ""))
    .join(" ").replace(/\{[a-z_]+\}/g, "").trim();
}

/** Sous-titre : case vide retirée avec sa préposition (« Prix à Cocody en {mois} »). */
export function fillTitle(title: string, v: Values): string {
  return title.replace(/\s*(?:en|au|de)?\s*\{([a-z_]+)\}/g, (m, k: string) => {
    const val = v[k as keyof Values];
    return val ? m.replace(`{${k}}`, val) : "";
  }).trim();
}

/** Paragraphes d'une partie (séparés par une ligne vide). */
export const paragraphs = (text: string, v: Values) => text.split(/\n\s*\n/).map((p) => fillText(p.replace(/\n/g, " "), v)).filter(Boolean);

/** Titre Google et description avec les vrais chiffres. */
export function bottomMeta(h1: string, b: SeoBottom): { title: string; description: string } {
  // Meublés : « dès 15 000 FCFA la nuit », comme les recherches « appartement meublé Cocody prix ».
  const from = b.unit === "night" && b.min ? ` dès ${fcfaText(b.min)} la nuit` : "";
  const title = `${h1}${b.count > 0 ? ` – ${num(b.count)} ${b.unit === "night" ? "logement" : "annonce"}${b.count > 1 ? "s" : ""}${from}` : from} | Moboo`;
  const where = !b.zone || b.zone.level === "pays" ? "en Côte d’Ivoire" : `à ${b.zone.name}`;
  const lead = b.count > 0 ? `${num(b.count)} ${b.unit === "night" ? "logements" : "annonces"} « ${tidyTitle(b.label).toLowerCase()} » ${where} sur Moboo.ci.` : `${b.label} ${where} sur Moboo.ci.`;
  const word = b.unit === "month" ? "Loyer médian" : "Prix médian";
  const per = b.unit === "month" ? " par mois" : b.unit === "night" ? " la nuit" : "";
  const price = b.median ? ` ${word} : ${fcfaText(b.median)}${per}.` : "";
  const end = b.unit === "night" ? " Photos, disponibilités et réservation en ligne, acompte sécurisé." : " Photos, prix et contact direct des propriétaires et des agences.";
  const description = `${lead}${price}${end}`.length <= 170 ? `${lead}${price}${end}` : `${lead}${price}`;
  return { title, description: description.replace(/ /g, " ") };
}

/** Prix à la nuit d'un lieu (indice des prix de la nuitée) appliqués au bloc d'une page « meublés ». */
export function withNightPrices(b: SeoBottom, night: { min: number; from?: number; median: number; p25: number; p75: number } | null, studio?: { median: number } | null): SeoBottom {
  if (!night) return b;
  const where = !b.zone || b.zone.level === "pays" ? "en Côte d’Ivoire" : `à ${b.zone.name}`;
  const range = night.p25 < night.p75 ? `, et la moitié des logements se louent entre ${fcfaText(night.p25)} et ${fcfaText(night.p75)}` : "";
  const q = { q: `Quel est le prix d’un appartement meublé ${where} ?`, a: `D’après les prix affichés par les hôtes sur Moboo.ci, la nuit coûte ${fcfaText(night.median)} en prix médian${range}.${studio ? ` Un studio se loue autour de ${fcfaText(studio.median)} la nuit.` : ""} Les premiers prix commencent à ${fcfaText(night.min)}.` };
  return { ...b, median: night.median, p25: night.p25, p75: night.p75, min: night.from ?? night.min, unit: "night", faq: [q, ...b.faq] };
}
