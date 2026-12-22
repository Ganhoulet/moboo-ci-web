/**
 * Durées de réservation d'un lieu de travail (coworking, bureau, salle de réunion) :
 * à l'heure, au mois, et au poste. Mêmes règles que le moteur, qui reste seul juge du prix.
 */
export const DUREE_LABEL: Record<string, string> = {
  heure: "À l’heure", matinee: "Matinée", apres_midi: "Après-midi", soiree: "Soirée", journee: "Journée entière", mois: "Au mois",
};

/** À l'heure ou au poste : tout est payé en ligne. */
export const toutEnLigne = (creneau: string | null | undefined, postes: number | null | undefined) => creneau === "heure" || !!postes;

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 && !mot.endsWith("s") ? "s" : ""}`;

export interface BaremeCourt { freeCancelHours: number }
export interface BaremeMois { freeCancelDays: number; halfCancelPercent: number }
/** Règle d'annulation propre à la durée choisie ; null = barème général de l'espace. */
export function regleAnnulation(creneau: string | null | undefined, postes: number | null | undefined, courte: BaremeCourt, mois: BaremeMois): string | null {
  if (creneau === "mois") {
    return `remboursé à 100 % jusqu’à ${pluriel(mois.freeCancelDays, "jour")} avant le début, à ${mois.halfCancelPercent} % jusqu’au début, puis non remboursé`;
  }
  if (toutEnLigne(creneau, postes)) return `remboursé à 100 % jusqu’à ${pluriel(courte.freeCancelHours, "heure")} avant le début, puis non remboursé`;
  return null;
}

/** Adresse du devis selon la durée choisie. */
export function devisQuery(q: { date: string; creneau: string; jours: number; personnes: number; debut?: string | null; heures?: number; mois?: number; options?: string[] }): string {
  const p = new URLSearchParams({ date: q.date, creneau: q.creneau, jours: String(q.creneau === "journee" ? q.jours : 1), invites: String(q.personnes || 1) });
  if (q.creneau === "heure") { p.set("debut", q.debut ?? ""); p.set("heures", String(q.heures ?? 1)); }
  if (q.creneau === "mois") p.set("mois", String(q.mois ?? 1));
  if (q.options?.length) p.set("options", q.options.join(","));
  return p.toString();
}

/** Même règle que le moteur : heure, poste ou demi-journée, un seul jour, sous le plafond. */
export function payableALArrivee(main: { actif: boolean; plafond: number } | null | undefined, creneau: string | null, postes: number | null | undefined, nbJours: number, total: number | null | undefined): boolean {
  if (!main?.actif || !creneau || creneau === "mois" || nbJours > 1 || !total || total > main.plafond) return false;
  return !!postes || ["heure", "matinee", "apres_midi", "soiree"].includes(creneau);
}
