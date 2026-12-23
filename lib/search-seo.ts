// Pages de recherche (/annonces?…) vues par Google : les trois onglets ont leur
// titre ; une recherche qui a sa page de quartier la désigne comme adresse
// officielle ; les autres sont suivies mais pas indexées (combinaisons sans fin).
// Fonctions pures, testées dans tests/search-seo.test.mjs.
import { placeSlug, type QuarterLink } from "./quarter-links";

export interface SearchSeo { title: string | null; description: string | null; canonical: string | null; noindex: boolean }
type Params = Record<string, string | string[] | undefined>;

const TABS: Record<string, { title: string; description: string }> = {
  rent: { title: "Maisons, appartements et studios à louer en Côte d’Ivoire | Moboo.ci", description: "Appartements, studios, villas et bureaux à louer à Abidjan et en Côte d’Ivoire. Photos, prix et contact direct des propriétaires et des agences." },
  sale: { title: "Terrains, villas et maisons à vendre en Côte d’Ivoire | Moboo.ci", description: "Terrains, villas, maisons et appartements à vendre à Abidjan et en Côte d’Ivoire. Photos, prix et contact direct des propriétaires et des agences." },
  furnished: { title: "Meublés à réserver à la nuit en Côte d’Ivoire | Moboo.ci", description: "Studios, appartements et villas meublés à réserver en ligne à Abidjan et en Côte d’Ivoire : photos, prix à la nuit et disponibilités." },
};
/** Filtres qui changent la liste ; les autres paramètres (suivi des publicités) sont ignorés. */
const FILTERS = ["q", "propertyType", "bedrooms", "priceMin", "priceMax", "page", "sort", "agent", "lat", "lng", "radius", "reservable", "checkIn", "checkOut", "guests", "date", "days", "espace"];

export function searchSeo(params: Params, links: QuarterLink[]): SearchSeo {
  const val = (k: string) => String((Array.isArray(params[k]) ? params[k]![0] : params[k]) ?? "").trim();
  const used = FILTERS.filter((k) => val(k) && !(k === "page" && val(k) === "1"));
  const raw = val("transaction");
  const tx = TABS[raw] ? raw : "";
  if (!used.length) {
    return tx ? { ...TABS[tx], canonical: `/annonces?transaction=${tx}`, noindex: false } : { title: null, description: null, canonical: "/annonces", noindex: false };
  }
  const none = { title: null, description: null, canonical: null, noindex: true };
  if (used.some((k) => k !== "q" && k !== "propertyType")) return none;
  const type = val("propertyType") || null;
  const zone = val("q") ? placeSlug(val("q")) : "cote-divoire";
  const want = tx || (type ? "" : "hub");
  if (!want || (!val("q") && !type)) return none;
  const page = links.find((l) => l.kind === "landing" && !l.noindex && l.source === "generator" && l.genMeta && !l.genMeta.mod
    && l.genMeta.tx === want && (l.genMeta.type ?? null) === type && l.genMeta.zone === zone);
  return page ? { title: page.title, description: null, canonical: `/${page.slug}`, noindex: false } : none;
}
