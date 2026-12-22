/** Champs d'une demande de réservation d'espace : fournis par le moteur selon le type d'espace. */
export interface ChampsReservation { question: string; motifs: string[]; personnes: "invités" | "personnes"; nombre: number; precision: string }

/** Moteur plus ancien ou réponse incomplète : champs généraux. */
export function champsOuDefaut(c: ChampsReservation | null | undefined, travail = false): ChampsReservation {
  if (c && Array.isArray(c.motifs) && c.motifs.length) return c;
  return travail
    ? { question: "Pour quoi réservez-vous ?", motifs: ["travail", "réunion", "formation", "autre"], personnes: "personnes", nombre: 1, precision: "Entreprise ou objet (facultatif)" }
    : { question: "Quel événement organisez-vous ?", motifs: ["mariage", "anniversaire", "réception", "conférence", "autre"], personnes: "invités", nombre: 50, precision: "Nom de l’événement (facultatif)" };
}

export interface QuestionVisite { nom: string; label: string; choix: string[] }
/** Question utile à l'annonceur avant une visite, selon le bien (facultative). */
export function questionVisite(l: { transaction?: string | null; propertyType?: string | null }): QuestionVisite {
  const t = String(l.propertyType ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/terrain|lot|ferme|plantation/.test(t)) return { nom: "Projet", label: "Votre projet sur ce terrain", choix: ["Construire ma maison", "Construire pour louer ou vendre", "Activité ou commerce", "Investir", "Pas encore décidé"] };
  if (l.transaction === "sale") return { nom: "Financement", label: "Comment financez-vous l’achat ?", choix: ["Au comptant", "Avec un prêt bancaire", "En plusieurs paiements", "Pas encore décidé"] };
  if (/bureau|magasin|boutique|entrepot|commerc|local|immeuble/.test(t)) return { nom: "Usage prévu", label: "Que ferez-vous de ce local ?", choix: ["Bureaux", "Boutique", "Restaurant ou maquis", "Stockage", "Autre activité"] };
  return { nom: "Emménagement", label: "Quand souhaitez-vous emménager ?", choix: ["Tout de suite", "Dans le mois", "Dans 2 ou 3 mois", "Plus tard"] };
}
export const MOMENTS_VISITE = ["Matin", "Après-midi", "Fin de journée"];
