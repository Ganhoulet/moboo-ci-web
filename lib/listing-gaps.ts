// Annonces à compléter : fonctions pures, testées dans tests/listing-gaps.test.mjs.
export type GapKey = "price" | "description" | "place" | "photos";
export interface Gap { key: GapKey; suggest?: number }

const LABEL: Record<GapKey, string> = { price: "prix à vérifier", description: "description", place: "quartier", photos: "photos" };
export const gapLabels = (gaps: Gap[]) => gaps.map((g) => LABEL[g.key]).join(", ");

/** Prix faux d'abord (l'annonce est introuvable), puis les plus vues ; il ne manque que des photos : à la fin. */
export function completionOrder<T extends { views: number; gaps?: Gap[] }>(items: T[]): T[] {
  const rank = (l: T) => (l.gaps?.some((g) => g.key === "price") ? 0 : l.gaps?.some((g) => g.key !== "photos") ? 1 : 2);
  return items.filter((l) => l.gaps?.length).sort((a, b) => rank(a) - rank(b) || b.views - a.views);
}

/** Numéro de téléphone recopié dans le texte (les boutons d'appel le donnent déjà). */
export const hasPhone = (s: string) => /(?:\d[\s.-]?){8,}/.test(s.replace(/\d{1,3}(?:[\s.]\d{3})+\s*(?:f|fcfa|cfa|francs?|m²|m2)\b/gi, ""));
