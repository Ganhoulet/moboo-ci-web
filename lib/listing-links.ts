// Fiche d'une annonce → pages de quartier (« Appartements à louer à Cocody ») : fil d'Ariane et
// « Continuer la recherche ». Fonctions pures, testées dans tests/listing-links.test.mjs.
import { placeSlug, type QuarterLink } from "./quarter-links";

export interface RelatedLink { href: string; label: string }
export interface ListingPlace { transaction: string; furnished?: boolean; propertyType?: string | null; title?: string | null; quartier?: string | null; commune?: string | null; city?: string | null }

/** Types rangés sous le nom des pages. */
const TYPE: Record<string, string> = { maison: "villa", "maison-familiale": "villa", "villa-meublee": "villa", parcelles: "terrain", parcelle: "terrain", "bureaux-commerces": "bureau" };
/** Quartier cité seul : sa commune aussi. */
const PARENT: Record<string, string> = { angre: "cocody", riviera: "cocody", "2-plateaux": "cocody", attoban: "cocody", abatta: "cocody", "m-badon": "cocody", blockhaus: "cocody", bietry: "marcory", "zone-4": "marcory" };
const ABIDJAN = new Set(["cocody", "yopougon", "marcory", "koumassi", "treichville", "plateau", "adjame", "abobo", "port-bouet", "attecoube", "bingerville", "songon", "anyama"]);
const TOWN = new Set(["grand-bassam", "bonoua", "assinie", "jacqueville", "dabou", "yamoussoukro", "san-pedro", "bouake", "korhogo", "daloa", "man", "divo", "abengourou", "agboville", "issia", "aboisso", "adzope"]);
/** « Man » ou « Baba » dans un titre peut être un autre mot : lus dans le lieu saisi seulement. */
const AMBIGUOUS = new Set(["man", "baba", "danga", "modeste", "plateau"]);

/** Pages reprises de l'ancien site : lieu et type lus dans le titre. */
function oldMeta(l: QuarterLink): { tx: string; type: string | null; zone: string; zoneName: string } | null {
  const m = /^(Maisons et villas|Terrains?|Appartements?|Studios?) (à louer|à vendre|meublés) (?:à|au) (.+)$/i.exec(l.title.trim());
  if (!m) return null;
  const tx = /louer/i.test(m[2]) ? "rent" : /vendre/i.test(m[2]) ? "sale" : "furnished";
  const type = tx === "furnished" ? null : /^maison/i.test(m[1]) ? "villa" : /^terrain/i.test(m[1]) ? "terrain" : /^studio/i.test(m[1]) ? "studio" : "appartement";
  return { tx, type, zone: placeSlug(m[3]), zoneName: m[3] };
}

const norm = (s: string) => `-${placeSlug(s)}-`
  .replace(/-(?:les-)?(?:2|deux|ii)-plateaux?-/g, "-2-plateaux-").replace(/-plateau-dokui-/g, "-plateau-dokui-abobo-")
  .replace(/-(?<!grand-)bassam-/g, "-grand-bassam-").replace(/-m-?badon-/g, "-m-badon-").replace(/-rivi?[eé]?ra-/g, "-riviera-");

/** Lieux d'une annonce parmi ceux qui ont une page, du plus précis au plus large. */
export function listingZones(p: ListingPlace, known: Set<string>): string[] {
  const field = norm([p.quartier, p.commune, p.city].filter(Boolean).join(" ")), title = norm(p.title ?? "");
  const has = (t: string, z: string) => t.includes(`-${z}-`) && !(z === "plateau" && t.includes("-plateau-dokui-"));
  const hit = new Set([...known, ...ABIDJAN, ...TOWN, ...Object.keys(PARENT)].filter((z) => z !== "abidjan" && z !== "cote-divoire" && (has(field, z) || (!AMBIGUOUS.has(z) && has(title, z)))));
  for (const z of [...hit]) for (const [q, c] of Object.entries(PARENT)) if (z === q || z.startsWith(`${q}-`)) hit.add(c);
  const towns = [...hit].some((z) => TOWN.has(z));
  const rank = (z: string) => (ABIDJAN.has(z) || TOWN.has(z) ? 1 : 0);
  const out = [...hit].sort((a, b) => rank(a) - rank(b) || b.split("-").length - a.split("-").length || b.length - a.length);
  // Ville de l'intérieur ou de la côte : « Abidjan » n'est alors que la valeur par défaut du formulaire.
  if (!towns && (has(field, "abidjan") || has(title, "abidjan") || out.some((z) => ABIDJAN.has(z)))) out.push("abidjan");
  return [...out, "cote-divoire"].filter((z) => known.has(z));
}

/** Type mal rangé (« Autre », « Résidentiels ») : lu dans le titre. */
function typeOf(p: ListingPlace, has: (t: string) => boolean): string {
  const t = p.propertyType ?? "", known = TYPE[t] ?? t;
  if (has(known)) return known;
  const w = placeSlug(p.title ?? "").split("-");
  const said = (["terrain", "duplex", "triplex", "immeuble", "studio", "villa", "maison", "appartement", "bureau", "magasin"] as const).find((x) => w.includes(x) || w.includes(`${x}s`));
  return said ? TYPE[said] ?? said : known;
}

const short = (t: string) => t.replace(/ : prix, annonces et vie de quartier$/, "").trim();

/** `crumb` : la page la plus précise du même type de bien ; `links` : pages proches, de la plus précise à la plus large. */
export function relatedPages(p: ListingPlace, all: QuarterLink[], max = 10): { crumb: RelatedLink | null; links: RelatedLink[] } {
  const pages = all.filter((l) => l.kind === "landing" && !l.noindex).flatMap((l) => {
    if (l.source === "generator") {
      const m = l.genMeta;
      return m && !m.mod && m.zone && (l.listingCount ?? 0) >= 3 ? [{ href: `/${l.slug}`, label: short(l.title), tx: m.tx ?? "", type: m.type ?? null, zone: m.zone }] : [];
    }
    const m = oldMeta(l);
    return m ? [{ href: `/${l.slug}`, label: l.title.trim(), tx: m.tx, type: m.type, zone: m.zone }] : [];
  });
  const tx = p.furnished ? "furnished" : p.transaction, type = p.furnished ? null : typeOf(p, (t) => pages.some((x) => x.tx === tx && x.type === t));
  const zones = listingZones(p, new Set(pages.map((x) => x.zone)));
  const at = (z: string, f: (x: (typeof pages)[number]) => boolean) => pages.filter((x) => x.zone === z && f(x));
  const same = zones.flatMap((z) => at(z, (x) => x.tx === tx && x.type === type));
  const generic = zones.flatMap((z) => at(z, (x) => x.tx === tx && x.type === null));
  const near = zones.filter((z) => z !== "cote-divoire");
  const hubs = near.slice(0, 2).flatMap((z) => at(z, (x) => x.tx === "hub"));
  const others = near.slice(0, 3).flatMap((z) => at(z, (x) => x.tx === tx && x.type !== type));
  const seen = new Set<string>();
  const links = [...same.slice(0, 4), ...hubs.slice(0, 1), ...generic.slice(0, 1), ...others, ...same.slice(4), ...generic.slice(1)]
    .filter((x) => !seen.has(x.href) && seen.add(x.href)).slice(0, max).map(({ href, label }) => ({ href, label }));
  const best = same.find((x) => x.zone !== "cote-divoire") ?? generic.find((x) => x.zone !== "cote-divoire") ?? same[0] ?? null;
  return { crumb: best ? { href: best.href, label: best.label } : null, links };
}
