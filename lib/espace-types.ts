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

/** Titre et description pour Google de chaque liste d'espaces (un texte par type). */
const ESPACE_SEO: Record<string, [string, string]> = {
  salle_mariage: ["Salles de fête et de mariage à louer en Côte d’Ivoire", "Comparez des salles de fête et de réception à Abidjan et à l’intérieur : photos, capacité, prix et demande de date en ligne."],
  conference: ["Salles de réunion et de conférence à louer à Abidjan", "Réservez une salle de réunion, de formation ou de conférence à l’heure, à la demi-journée ou à la journée : capacité, équipements et prix."],
  maquis: ["Maquis et restaurants à privatiser en Côte d’Ivoire", "Privatisez un maquis ou un restaurant pour un anniversaire, un repas d’équipe ou une fête : photos, capacité et prix."],
  club: ["Clubs et lounges à privatiser à Abidjan", "Trouvez un club, un lounge ou un bar à privatiser pour votre soirée : ambiance, capacité, prix et demande en ligne."],
  jardin: ["Jardins et espaces en plein air à louer pour un événement", "Jardins, parcs et cours à louer pour une cérémonie, une garden-party ou une séance photo en Côte d’Ivoire."],
  rooftop: ["Rooftops et terrasses à louer à Abidjan", "Réservez un rooftop ou une terrasse avec vue pour un afterwork, un anniversaire ou un lancement : photos, capacité et prix."],
  villa: ["Villas à louer pour un événement en Côte d’Ivoire", "Villas avec piscine ou jardin pour une fête, un séminaire ou un tournage : règles, capacité, caution et prix affichés."],
  culturel: ["Galeries, théâtres et espaces culturels à louer", "Louez une galerie, une scène ou un centre culturel pour une exposition, un spectacle, un atelier ou une conférence."],
  coworking: ["Coworking à Abidjan et en Côte d’Ivoire : réserver un espace", "Réservez un poste ou un espace de coworking à l’heure, à la journée ou au mois : Wi-Fi, climatisation, capacité et prix en FCFA."],
  corporate: ["Bureaux à louer à l’heure, à la journée ou au mois à Abidjan", "Un bureau équipé pour quelques heures de travail ou plusieurs jours : prix à l’heure, à la journée ou au mois, sans bail."],
  plage: ["Plages, paillotes et bords de lagune à louer", "Louez un espace au bord de l’eau à Grand-Bassam, Assinie ou Abidjan pour un mariage, une sortie de groupe ou un team building."],
  studio_photo: ["Studios photo et lieux de tournage à louer à Abidjan", "Réservez un studio photo ou un décor à la demi-journée ou à la journée : lumières, dimensions, équipements et prix."],
};
export function espaceSeo(type?: string): { title: string; description: string } {
  const [title, description] = (type && ESPACE_SEO[type]) || ["Location d’espaces et de salles en Côte d’Ivoire", "Salles de fête, salles de réunion, coworking, villas, jardins et rooftops : comparez les espaces et demandez votre date en ligne."];
  return { title: `${title} | Moboo.ci`, description };
}

/** Nom d'un type sur la fiche de l'espace. */
export const ESPACE_TYPE_LABEL: Record<string, string> = {
  salle_mariage: "Salle de réception", conference: "Salle de réunion ou de conférence", coworking: "Coworking",
  corporate: "Bureau ou espace pro", rooftop: "Rooftop", jardin: "Jardin", villa: "Villa", club: "Club",
  culturel: "Espace culturel", maquis: "Maquis", plage: "Plage", studio_photo: "Studio photo",
};

/** Lieux de travail : on y réserve pour travailler ou se réunir, pas pour une fête. */
export const isWorkspace = (type?: string | null) => ["coworking", "corporate", "conference"].includes(String(type ?? ""));

type Formule = { type?: string | null; prix?: number | null };
const JOURNEE = ["matinee", "apres_midi", "soiree", "journee", "forfait"];
/** Prix « dès » : une formule à la demi-journée ou à la journée ; sinon l'heure, puis le mois (lieux de travail). */
export function fromTarif<T extends Formule>(tarifs: T[]): T | null {
  const priced = tarifs.filter((t) => (t.prix ?? 0) > 0);
  const parmi = [JOURNEE, ["heure"], ["mois"]].map((types) => priced.filter((t) => types.includes(String(t.type ?? "")))).find((l) => l.length) ?? priced;
  return parmi.slice().sort((a, b) => a.prix! - b.prix!)[0] ?? null;
}
/** Unité à écrire après un prix à l'heure ou au mois. */
export const uniteTarif = (type?: string | null) => (type === "heure" ? "/ heure" : type === "mois" ? "/ mois" : undefined);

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
