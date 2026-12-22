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
  { v: "corporate", l: "Bureaux et espaces pro" },
  { v: "plage", l: "Plages et bords de lagune" },
  { v: "studio_photo", l: "Studios photo" },
];

/** Nom d'un type sur la fiche de l'espace. */
export const ESPACE_TYPE_LABEL: Record<string, string> = {
  salle_mariage: "Salle de réception", conference: "Salle de réunion ou de conférence", coworking: "Coworking",
  corporate: "Bureau ou espace pro", rooftop: "Rooftop", jardin: "Jardin", villa: "Villa", club: "Club",
  culturel: "Espace culturel", maquis: "Maquis", plage: "Plage", studio_photo: "Studio photo",
};

/** Lieux de travail : on y réserve pour travailler ou se réunir, pas pour une fête. */
export const isWorkspace = (type?: string | null) => ["coworking", "corporate", "conference"].includes(String(type ?? ""));

type Formule = { type?: string | null; prix?: number | null };
/** Prix « dès » : seulement les formules réservables en ligne (un prix à l'heure n'est pas un prix à la journée). */
export function fromTarif<T extends Formule>(tarifs: T[]): T | null {
  const priced = tarifs.filter((t) => (t.prix ?? 0) > 0);
  const bookable = priced.filter((t) => ["matinee", "apres_midi", "soiree", "journee", "forfait"].includes(String(t.type ?? "")));
  return (bookable.length ? bookable : priced).slice().sort((a, b) => a.prix! - b.prix!)[0] ?? null;
}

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
