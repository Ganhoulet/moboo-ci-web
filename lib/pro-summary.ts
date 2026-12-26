// Page d'un pro : ses lieux et ses biens, lus dans ses annonces en ligne (la plupart des profils
// n'ont ni zone ni présentation). Rien n'est supposé : ce qui manque n'est pas écrit.
// Fonctions pures, testées dans tests/pro-summary.test.mjs.
import { listingZones, relatedPages, type RelatedLink } from "./listing-links";
import type { QuarterLink } from "./quarter-links";

export interface ProListing { transaction: string; propertyType: string; listingKind?: string | null; title: string; price: number | null; priceUnit?: string | null; quartier?: string | null; commune?: string | null; city?: string | null }

const PLACE: Record<string, string> = {
  cocody: "Cocody", yopougon: "Yopougon", marcory: "Marcory", koumassi: "Koumassi", treichville: "Treichville", plateau: "Plateau", adjame: "Adjamé", abobo: "Abobo",
  "port-bouet": "Port-Bouët", attecoube: "Attécoubé", bingerville: "Bingerville", songon: "Songon", anyama: "Anyama", "grand-bassam": "Grand-Bassam", bonoua: "Bonoua", assinie: "Assinie",
  jacqueville: "Jacqueville", dabou: "Dabou", yamoussoukro: "Yamoussoukro", "san-pedro": "San-Pédro", bouake: "Bouaké", korhogo: "Korhogo", daloa: "Daloa", man: "Man", divo: "Divo",
  abengourou: "Abengourou", agboville: "Agboville", issia: "Issia", aboisso: "Aboisso", adzope: "Adzopé", abidjan: "Abidjan",
};
const KNOWN = new Set(Object.keys(PLACE));

const NOUN: Record<string, [string, string]> = {
  appartement: ["appartement", "appartements"], "appartement-meublee": ["appartement meublé", "appartements meublés"], studio: ["studio", "studios"], "studio-meublee": ["studio meublé", "studios meublés"],
  villa: ["villa", "villas"], "villa-meublee": ["villa meublée", "villas meublées"], maison: ["maison", "maisons"], "maison-familiale": ["maison", "maisons"], duplex: ["duplex", "duplex"], triplex: ["triplex", "triplex"],
  terrain: ["terrain", "terrains"], parcelles: ["terrain", "terrains"], parcelle: ["terrain", "terrains"], immeuble: ["immeuble", "immeubles"], bureau: ["bureau", "bureaux"],
  "bureaux-commerces": ["local professionnel", "locaux professionnels"], magasin: ["magasin", "magasins"], boutique: ["boutique", "boutiques"], entrepot: ["entrepôt", "entrepôts"],
};

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;
const list = (a: string[]) => (a.length < 2 ? a[0] ?? "" : `${a.slice(0, -1).join(", ")} et ${a[a.length - 1]}`);
/** « à Cocody », « au Plateau », « à Cocody et au Plateau ». */
export const atPlaces = (names: string[]) => list([...names].sort((a, b) => Number(/^plateau$/i.test(a)) - Number(/^plateau$/i.test(b))).map((n) => (/^plateau$/i.test(n) ? "au Plateau" : `à ${n}`)))
  .replace(/, à /g, ", ").replace(/ et à /g, " et ");

/** Communes et villes de ses annonces, les plus fréquentes d'abord (une seule par annonce). */
export function proPlaces(items: ProListing[]): { slug: string; name: string; count: number }[] {
  const n = new Map<string, number>();
  for (const l of items) { const z = listingZones(l, KNOWN)[0]; if (z) n.set(z, (n.get(z) ?? 0) + 1); }
  // « Abidjan » seul n'ajoute rien quand une commune d'Abidjan est connue.
  const out = [...n].map(([slug, count]) => ({ slug, name: PLACE[slug], count })).sort((a, b) => b.count - a.count);
  return out.length > 1 ? out.filter((x) => x.slug !== "abidjan") : out;
}

/** « 2 appartements à louer », « 1 terrain à vendre »… les plus nombreux d'abord. */
export function proGoods(items: ProListing[]): string[] {
  const n = new Map<string, number>();
  for (const l of items) { const k = `${NOUN[l.propertyType] ? NOUN[l.propertyType][1] : "biens"}|${l.transaction === "sale" ? "à vendre" : "à louer"}`; n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]).map(([k, c]) => {
    const [plural, tx] = k.split("|");
    const one = Object.values(NOUN).find((x) => x[1] === plural)?.[0] ?? "bien";
    return `${c} ${c > 1 ? plural : one} ${tx}`;
  });
}

/** Prix demandés, sans les montants de saisie (« 5 FCFA ») : « loyers de 80 000 à 350 000 FCFA par mois ». */
export function proPrices(items: ProListing[]): string | null {
  const range = (l: ProListing[], min: number) => { const p = l.map((x) => Number(x.price)).filter((x) => x >= min).sort((a, b) => a - b); return p.length ? [p[0], p[p.length - 1]] : null; };
  const r = range(items.filter((l) => l.transaction !== "sale" && l.priceUnit === "month"), 10_000), s = range(items.filter((l) => l.transaction === "sale"), 500_000);
  const say = (x: number[], one: string, many: string, end: string) => (x[0] === x[1] ? `${one} de ${fcfa(x[0])}${end}` : `${many} de ${fcfa(x[0]).replace(" FCFA", "")} à ${fcfa(x[1])}${end}`);
  return list([r ? say(r, "loyer", "loyers", " par mois") : "", s ? say(s, "prix de vente", "prix de vente", "") : ""].filter(Boolean)) || null;
}

const lower = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

export interface ProSummary { title: string; description: string; about: string | null; places: { slug: string; name: string; count: number }[] }

/** Titre, description Google et présentation d'un pro. `areas` : zones qu'il a saisies (prioritaires) ; `total` : annonces en ligne (la page n'en charge que 60). */
export function proSummary(p: { name: string; label: string; areas?: string[]; listings: ProListing[]; total: number; rating?: string | null; closed?: number }): ProSummary {
  const places = proPlaces(p.listings), names = p.areas?.length ? p.areas : places.map((x) => x.name);
  const role = p.label.split(" · ")[0];
  let title = `${p.name} · ${role}`;
  for (const k of [2, 1]) { const t = `${title}${names.length >= k ? ` ${atPlaces(names.slice(0, k))}` : ""}`; if (names.length >= k && t.length <= 58) { title = t; break; } }
  const goods = proGoods(p.listings), partial = p.total > p.listings.length;
  const some = goods.slice(0, 3).join(", ");
  const count = `${p.total} annonce${p.total > 1 ? "s" : ""} en ligne`;
  const head = `${p.name}, ${lower(role)}${names.length ? ` ${atPlaces(names.slice(0, 3))}` : ""}`;
  const offer = !p.total ? "" : partial || goods.length > 3 ? ` : ${count}, dont ${some}` : ` : ${some}`;
  let description = `${head}${offer}.${p.rating ? ` ${p.rating}` : ""}${p.closed ? ` ${p.closed} transaction${p.closed > 1 ? "s" : ""} réalisée${p.closed > 1 ? "s" : ""}.` : ""}`;
  for (const end of p.total ? [" Photos, prix et contact direct par téléphone ou WhatsApp.", " Photos, prix et contact direct."] : [" Contact direct sur Moboo.ci."]) if (description.length + end.length <= 158) { description += end; break; }
  const prices = proPrices(p.listings);
  const about = !p.listings.length ? null
    : `${p.name} a ${!partial && goods.length === 1 ? `${goods[0]} sur Moboo.ci` : `${count} sur Moboo.ci${partial ? ", dont" : " :"} ${partial ? some : list(goods)}`}${places.length ? `, ${atPlaces(places.slice(0, 5).map((x) => x.name))}` : ""}.${prices ? ` ${prices.charAt(0).toUpperCase()}${prices.slice(1)}.` : ""}`;
  return { title, description, about, places };
}

/** Pages de recherche les plus proches de ses annonces (celles qui reviennent le plus d'abord). */
export function proLinks(items: ProListing[], all: QuarterLink[], max = 8): RelatedLink[] {
  const n = new Map<string, RelatedLink & { score: number }>();
  for (const l of items.slice(0, 20)) relatedPages({ ...l, furnished: l.listingKind === "furnished" }, all, 5).links.forEach((x, i) => {
    const e = n.get(x.href) ?? { ...x, score: 0 }; e.score += 5 - i; n.set(x.href, e);
  });
  return [...n.values()].sort((a, b) => b.score - a.score).slice(0, max).map(({ href, label }) => ({ href, label }));
}

/** Montant court : 45 M, 350 k. */
export function shortAmount(n: number): string {
  const f = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });
  return n >= 1e9 ? `${f(n / 1e9)} Md` : n >= 1e6 ? `${f(n / 1e6)} M` : n >= 1e3 ? `${f(n / 1e3, 0)} k` : f(n, 0);
}

export interface ProStats { closedTotal?: number; closedLast12?: number; sold?: number; rented?: number; priceMin?: number | null; priceMax?: number | null; avgSale?: number | null }

/** Chiffres de la page pro : seulement ceux qui existent (pas de « 0 transaction » ni de « — »). */
export function proStatCards(s: ProStats | null | undefined): { value: string; label: string; hint: string }[] {
  if (!s) return [];
  const out: { value: string; label: string; hint: string }[] = [];
  const n = (v: number, one: string) => (v ? [`${v} ${one}${v > 1 ? "s" : ""}`] : []);
  if (s.closedTotal) out.push({ value: String(s.closedTotal), label: s.closedTotal > 1 ? "Transactions réalisées" : "Transaction réalisée", hint: [...n(s.sold ?? 0, "vente"), ...n(s.rented ?? 0, "location")].join(" · ") });
  if (s.closedLast12) out.push({ value: String(s.closedLast12), label: "Sur 12 mois", hint: "ventes et locations" });
  // Prix de saisie (« 5 FCFA ») : fourchette trompeuse, on ne l'affiche pas.
  if (s.priceMin && s.priceMax && s.priceMin >= 100_000) {
    const [a, b] = [shortAmount(s.priceMin), shortAmount(s.priceMax)];
    out.push({ value: a === b ? a : `${a} – ${b}`, label: a === b ? "Prix de vente" : "Fourchette de prix", hint: "biens à vendre (FCFA)" });
  }
  if (s.avgSale) out.push({ value: shortAmount(s.avgSale), label: "Prix moyen vendu", hint: "FCFA" });
  return out;
}
