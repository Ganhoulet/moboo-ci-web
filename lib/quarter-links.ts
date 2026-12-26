// Accueil → pages de quartier : les pages du générateur SEO les plus fournies,
// rangées par recherche (« Appartements à louer », « Terrains à vendre »…).
// Fonctions pures, testées dans tests/quarter-links.test.mjs.

export interface QuarterLink {
  slug: string; kind: string; title: string; noindex: boolean; source?: string | null; listingCount?: number | null;
  hubLabel?: string | null; hubColumn?: string | null;
  genMeta?: { tx?: string; type?: string | null; zone?: string; zoneName?: string; level?: string; mod?: string | null } | null;
}
export interface QuarterColumn { title: string; links: { href: string; label: string }[] }

/** Colonnes de l'accueil : transaction, type de bien et ancienne colonne du même sujet. */
const COLUMNS: { title: string; tx: string; type: string | null; old?: string }[] = [
  { title: "Appartements à louer", tx: "rent", type: "appartement" },
  { title: "Studios à louer", tx: "rent", type: "studio" },
  { title: "Villas et maisons à louer", tx: "rent", type: "villa", old: "Maisons à louer" },
  { title: "Résidences meublées", tx: "furnished", type: null, old: "Résidences meublées" },
  { title: "Terrains à vendre", tx: "sale", type: "terrain", old: "Terrains à vendre" },
  { title: "Villas et maisons à vendre", tx: "sale", type: "villa", old: "Maisons à vendre" },
  { title: "Duplex à louer", tx: "rent", type: "duplex" },
  { title: "Duplex à vendre", tx: "sale", type: "duplex" },
  { title: "Immeubles à vendre", tx: "sale", type: "immeuble" },
  { title: "Tout l’immobilier par quartier", tx: "hub", type: null },
];

const usable = (l: QuarterLink) =>
  l.kind === "landing" && !l.noindex && l.source === "generator" && !!l.genMeta && !l.genMeta.mod && l.genMeta.level !== "pays" && (l.listingCount ?? 0) >= 3;
const byCount = (a: QuarterLink, b: QuarterLink) => (b.listingCount ?? 0) - (a.listingCount ?? 0);
const short = (t: string) => t.replace(/ : prix, annonces et vie de quartier$/, "");

/** Colonnes de liens vers les pages de quartier, les plus fournies d'abord, puis les anciennes pages du même sujet. */
export function quarterColumns(links: QuarterLink[], max = 20): QuarterColumn[] {
  const pages = links.filter(usable).sort(byCount);
  return COLUMNS.map((c) => {
    const mine = pages.filter((l) => l.genMeta!.tx === c.tx && (l.genMeta!.type ?? null) === c.type)
      .map((l) => ({ href: `/${l.slug}`, label: short(l.title) }));
    const old = c.old ? links.filter((l) => l.kind === "landing" && !l.noindex && l.source !== "generator" && l.hubColumn === c.old)
      .map((l) => ({ href: `/${l.slug}`, label: l.hubLabel?.trim().includes(" ") ? l.hubLabel : l.title })) : [];
    return { title: c.title, links: [...mine, ...old].slice(0, max) };
  }).filter((c) => c.links.length >= 2);
}

/** Pages de recherche d'une zone, les plus fournies d'abord (page « Agents immobiliers à … »). */
export function zonePages(links: QuarterLink[], zone: string, max = 12): { href: string; label: string; count: number }[] {
  return links.filter(usable).filter((l) => l.genMeta!.zone === zone && l.genMeta!.tx !== "hub" && !!(l.genMeta!.type || l.genMeta!.tx === "furnished"))
    .sort(byCount).slice(0, max).map((l) => ({ href: `/${l.slug}`, label: short(l.title), count: l.listingCount ?? 0 }));
}

/** Onglet « Toute la Côte d'Ivoire » : pages nationales du générateur, une par type de bien. */
export const NATIONAL_TAB = "Toute la Côte d'Ivoire";
export function nationalColumns(links: QuarterLink[]): QuarterColumn[] {
  const pages = links.filter((l) => l.kind === "landing" && !l.noindex && l.source === "generator" && !!l.genMeta && !l.genMeta.mod && l.genMeta.level === "pays" && (l.listingCount ?? 0) >= 3).sort(byCount);
  return [
    { title: "À louer", tx: ["rent"] },
    { title: "À vendre", tx: ["sale"] },
    { title: "Séjours et événements", tx: ["furnished", "event"] },
  ].map((c) => ({ title: c.title, links: pages.filter((l) => c.tx.includes(l.genMeta!.tx ?? "")).map((l) => ({ href: `/${l.slug}`, label: short(l.title) })) }))
    .filter((c) => c.links.length);
}

const OLD_STAYS: [string, string][] = [["appartements-meubles-a-cocody", "Cocody"], ["appartements-meubles-yopougon", "Yopougon"], ["residence-meublee-a-malory", "Marcory"]];
/** Page « Réserver » : lieux où l'on trouve le plus de meublés. */
export function stayPages(links: QuarterLink[], max = 12): { href: string; label: string; count: number | null }[] {
  // Communes dont la page date de l'ancien site (sans compteur dans la liste) : en premier.
  const old = OLD_STAYS.filter(([slug]) => links.some((l) => l.slug === slug && !l.noindex)).map(([slug, label]) => ({ href: `/${slug}`, label, count: null }));
  return [...old, ...links.filter(usable).filter((l) => l.genMeta!.tx === "furnished").sort(byCount).slice(0, max)
    .map((l) => ({ href: `/${l.slug}`, label: l.genMeta!.zoneName ?? short(l.title), count: l.listingCount ?? 0 }))].slice(0, max);
}

export const placeSlug = (s: string) => {
  const x = String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return ({ "deux-plateaux": "2-plateaux", "les-deux-plateaux": "2-plateaux", "ii-plateaux": "2-plateaux", bassam: "grand-bassam" } as Record<string, string>)[x] ?? x;
};

/** Pages « Immobilier à … » par lieu : adresse et vrai nombre d'annonces. */
export function placeHubs(links: QuarterLink[]): Map<string, { href: string; name: string; count: number }> {
  return new Map(links.filter(usable).filter((l) => l.genMeta!.tx === "hub").sort(byCount)
    .map((l) => [l.genMeta!.zone ?? "", { href: `/${l.slug}`, name: l.genMeta!.zoneName ?? "", count: l.listingCount ?? 0 }] as const));
}

/** Lieux distincts : « Riviera Faya » ne s'ajoute pas à « Riviera », ni Abidjan à ses quartiers. */
export function distinctPlaces<T>(hubs: [string, T][]): [string, T][] {
  const out: [string, T][] = [];
  const inside = (a: string, b: string) => `-${a}-`.includes(`-${b}-`);
  for (const h of hubs) if (h[0] !== "abidjan" && !out.some(([z]) => inside(h[0], z) || inside(z, h[0]))) out.push(h);
  return out;
}
