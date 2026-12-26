export type Onglet = "marche" | "bourse" | "zones" | "activite" | "opportunites" | "direct";
export type TypeBloc = "actualite" | "chiffre" | "graphique" | "lien";
export type Etat = "en_ligne" | "masque" | "programme" | "termine";

/** Bloc de l'écran « Mon marché » (Moboo Pro). « sys:… » = bloc intégré à l'application. */
export interface Bloc {
  ref: string; cle: string | null; type: TypeBloc | "systeme"; onglet: Onglet; libelle: string; titrable: boolean;
  titre: string | null; texte: string | null; image: string | null; lien: string | null; lienLibelle: string | null;
  valeur: string | null; sous: string | null; variation: number | null; couleur: string;
  commune: string | null; tx: "rent" | "sale"; segment: string; jours: number;
  communes: string[]; cible: string; debut: string | null; fin: string | null; visible: boolean; acces: string; etat: Etat;
  legende?: string; serie?: { jour: string; valeur: number }[];
}
/** Paiements Moboo Pro : `enabled` pour tous, puis par métier (agency, agent, owner). */
export interface ContenuData { segments: Record<string, string>; blocs: Bloc[]; paiements?: Record<string, boolean> }

export const ONGLETS: [Onglet, string][] = [["marche", "Marché"], ["bourse", "Bourse"], ["zones", "Mes zones"], ["activite", "Mon activité"], ["opportunites", "Opportunités"], ["direct", "En direct"]];
export const TYPES: [TypeBloc, string, string][] = [
  ["actualite", "Actualité ou conseil", "Un titre, un texte et une image."],
  ["chiffre", "Chiffre clé", "Un grand chiffre, avec sa variation."],
  ["graphique", "Courbe de prix", "Tracée avec les relevés quotidiens de Moboo."],
  ["lien", "Lien", "Un bouton vers un rapport ou une page."],
];
export const COULEURS: [string, string, string][] = [["blue", "Bleu", "#1565C0"], ["orange", "Orange", "#E65100"], ["green", "Vert", "#2E7D32"], ["purple", "Violet", "#7B1FA2"], ["teal", "Turquoise", "#00796B"]];
export const CIBLES: [string, string][] = [["tous", "Tout le monde"], ["agence", "Agences et agents"], ["proprietaire", "Propriétaires"]];
export const ACCES: [string, string][] = [["starter", "Gratuit"], ["pro", "Pro"], ["business", "Business"], ["enterprise", "Enterprise"]];
export const ETATS: Record<Etat, [string, string]> = {
  en_ligne: ["En ligne", "bg-emerald-50 text-emerald-800"], masque: ["Masqué", "bg-slate-200 text-slate-700"],
  programme: ["Programmé", "bg-blue-50 text-blue-800"], termine: ["Terminé", "bg-amber-50 text-amber-800"],
};
export const hex = (c: string) => COULEURS.find(([k]) => k === c)?.[2] ?? "#1565C0";
