// Pages d'une ville ou d'un quartier : annonces vraiment situées là d'abord, puis celles qui citent
// seulement le lieu dans leur texte. Fonctions pures, testées dans tests/city-pages.test.mjs.

const norm = (s: string) => `-${s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}-`
  .replace(/-(?<!grand-)bassam-/g, "-grand-bassam-").replace(/-(?:les-)?(?:2|deux|ii)-plateaux?-/g, "-2-plateaux-");

interface Card { title: string; zone?: string | null; price?: number | null; featured?: boolean; sponsored?: boolean; showcase?: boolean }

/** L'annonce est dans ce lieu : dit dans son titre ou son lieu saisi. */
export const isIn = (p: Card, place: string) => norm(`${p.title} ${p.zone ?? ""}`).includes(norm(place));

/** Mises en avant payées en tête, puis les annonces du lieu, puis les autres (et les prix de saisie comme « 5 FCFA ») ; l'ordre de chaque groupe est gardé. */
export function localFirst<T extends Card>(items: T[], place: string | null | undefined): T[] {
  if (!place?.trim()) return items;
  const rank = (p: T) => (p.featured || p.sponsored || p.showcase ? 0 : isIn(p, place) && !(p.price != null && p.price < 1000) ? 1 : 2);
  return items.map((p, i) => ({ p, i, r: rank(p) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.p);
}
