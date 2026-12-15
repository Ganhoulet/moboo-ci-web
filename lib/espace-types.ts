/**
 * Types d'espace de Moboo Event (champ « type » de l'espace), pour filtrer les espaces
 * sur le site : /annonces?transaction=event&espace=salle_mariage.
 * Même liste que le builder de l'application (ESPACE_TYPES).
 */
export const ESPACE_FILTERS: { v: string; l: string }[] = [
  { v: "salle_mariage", l: "Salles de fête" },
  { v: "conference", l: "Salles de réunion" },
  { v: "maquis", l: "Maquis et restaurants" },
  { v: "club", l: "Clubs et lounges" },
  { v: "jardin", l: "Jardins" },
  { v: "rooftop", l: "Rooftops" },
  { v: "villa", l: "Villas" },
  { v: "culturel", l: "Espaces culturels" },
  { v: "coworking", l: "Coworking" },
  { v: "corporate", l: "Espaces pro" },
];

/** Type d'espace reconnu, sinon undefined (adresse modifiée à la main). */
export function espaceFilter(v: unknown): { v: string; l: string } | undefined {
  return ESPACE_FILTERS.find((t) => t.v === v);
}

/**
 * Anciens liens du menu « Espaces » (recherche par mot : 2 salles trouvées sur 99, aucune
 * salle de réunion ; « Réserver en ligne » menait à une page vide) → filtre par type.
 * Appliqué aussi aux menus déjà enregistrés dans le back-office.
 */
const LEGACY: [RegExp, string][] = [
  [/^\/annonces\?transaction=event&q=salle$/i, "/annonces?transaction=event&espace=salle_mariage"],
  [/^\/annonces\?transaction=event&q=(r%C3%A9union|réunion|reunion)$/i, "/annonces?transaction=event&espace=conference"],
];
export function fixEspaceHref(href: string, parentHref?: string): string {
  const h = String(href || "").trim();
  for (const [re, to] of LEGACY) if (re.test(h)) return to;
  // « Réserver en ligne » sous « Espaces » : /reserver demande d'abord un bien → la liste des espaces.
  if (h === "/reserver" && parentHref && /transaction=event/.test(parentHref)) return "/annonces?transaction=event";
  return href;
}
