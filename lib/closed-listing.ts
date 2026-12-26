// Annonce retirée : textes de sa page. Fonctions pures, testées dans tests/closed-listing.test.mjs.
export interface ClosedListing {
  state: "sold" | "rented" | "gone";
  transaction: "rent" | "sale"; propertyType: string; listingKind?: string | null;
  city?: string | null; commune?: string | null; quartier?: string | null;
  title?: string; photo?: string | null; bedrooms?: number | null; surface?: number | null;
}

/** Mots de l'adresse (« 2-pieces-angre-a-louer-<id> » → « 2 pieces angre a louer ») : le lieu y est souvent, même sans champ rempli. */
export const wordsOf = (param: string) => {
  let s = param;
  try { s = decodeURIComponent(param); } catch { /* adresse mal codée : lue telle quelle */ }
  return s.replace(/-?[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, "").replace(/-[0-9a-f]{8}$/i, "").replace(/-/g, " ").trim();
};

export function closedText(l: ClosedListing, typeName: string, place: string) {
  const deal = l.state === "sold" ? "Déjà vendu" : l.state === "rented" ? "Déjà loué" : null;
  const kind = `${typeName} ${l.listingKind === "furnished" ? "meublé" : l.transaction === "sale" ? "à vendre" : "à louer"}`;
  return {
    badge: deal ?? "Plus disponible",
    heading: deal && l.title ? l.title : `${kind}${place ? ` · ${place}` : ""}`,
    title: deal && l.title ? `${deal} : ${l.title}` : "Annonce plus disponible",
    text: l.state === "sold" ? "Ce bien a trouvé son acheteur." : l.state === "rented" ? "Ce bien a trouvé son locataire." : "L’annonceur a retiré cette annonce, ou elle a expiré.",
  };
}
