/**
 * Pages « Chiffres du marché » du magazine : sections au choix (loyers par type,
 * prix de vente, comparaison des communes, résidences meublées et rendement,
 * évolution, quartiers, terrains, chiffres clés, texte libre). Chaque section se
 * remplit depuis les données Moboo.ci puis reste entièrement modifiable.
 */

export type DataKind = "kpis" | "rentTypes" | "saleTypes" | "compare" | "nightly" | "invest" | "trend" | "quartiers" | "land" | "text";

export interface DataRow {
  label: string;
  value: string;
  /** Fourchette ou détail (ex. « 80 000 – 160 000 »). */
  range: string;
  note: string;
  /** Ligne mise en avant (commune du magazine). */
  hl?: boolean;
}

export interface DataBlock {
  id: string;
  kind: DataKind;
  title: string;
  sub: string;
  rows: DataRow[];
  text: string;
  source: string;
  /** Pleine largeur de page (sinon une demi-colonne). */
  wide: boolean;
  /** Présentation des lignes : barres, tableau ou grands chiffres. */
  look: "bars" | "table" | "kpis";
  /** Paramètre de calcul (rendement meublé : taux d'occupation en %). */
  param?: number;
}

export const DATA_KINDS: { kind: DataKind; label: string; hint: string; look: DataBlock["look"]; wide: boolean; title: (z: string) => string; sub: string }[] = [
  { kind: "kpis", label: "Chiffres clés de la zone", hint: "Loyer médian, prix de vente médian, nombre d’annonces, prix à la nuit.", look: "kpis", wide: true, title: (z) => `${z} en chiffres`, sub: "Annonces publiées sur Moboo.ci" },
  { kind: "rentTypes", label: "Loyers par type de bien", hint: "Studio, 2 pièces, 3 pièces… loyer médian et fourchette.", look: "bars", wide: false, title: (z) => `Combien coûte un loyer à ${z} ?`, sub: "Loyer mensuel médian et fourchette habituelle" },
  { kind: "saleTypes", label: "Prix de vente par type", hint: "Pour les acheteurs : prix médian par type de bien.", look: "bars", wide: false, title: (z) => `Acheter à ${z}`, sub: "Prix de vente médian et fourchette" },
  { kind: "compare", label: "Comparer les communes", hint: "Loyer médian de la zone face aux autres communes.", look: "bars", wide: false, title: () => "Les loyers commune par commune", sub: "Loyer mensuel médian, toutes annonces" },
  { kind: "nightly", label: "Résidences meublées : prix à la nuit", hint: "Prix médian à la nuit par type de logement meublé.", look: "bars", wide: false, title: (z) => `Meublés à ${z} : prix à la nuit`, sub: "Prix affichés par les hôtes sur Moboo.ci" },
  { kind: "invest", label: "Investir dans un meublé", hint: "Revenu estimé d’un meublé face à une location classique (taux d’occupation réglable).", look: "table", wide: false, title: (z) => `Investir dans un meublé à ${z}`, sub: "Estimation, avant charges" },
  { kind: "trend", label: "Évolution des prix", hint: "Loyer et prix de vente médians mois par mois (Intelligence immobilière).", look: "table", wide: false, title: (z) => `Évolution du marché à ${z}`, sub: "Médianes mensuelles des annonces" },
  { kind: "quartiers", label: "Loyers par quartier", hint: "Loyer médian dans chaque quartier de la commune (Intelligence immobilière).", look: "bars", wide: false, title: (z) => `Les quartiers de ${z}`, sub: "Loyer mensuel médian par quartier" },
  { kind: "land", label: "Prix des terrains au m²", hint: "Prix au m² relevés par zone (Intelligence immobilière).", look: "table", wide: false, title: (z) => `Terrains : le prix au m² à ${z}`, sub: "Relevés de prix au m²" },
  { kind: "text", label: "Texte libre / conseil", hint: "Un encadré à écrire soi-même : conseils, actualité, interview…", look: "table", wide: false, title: () => "Le conseil Moboo", sub: "" },
];

export const kindInfo = (k: DataKind) => DATA_KINDS.find((d) => d.kind === k) ?? DATA_KINDS[DATA_KINDS.length - 1];

const uid = () => Math.random().toString(36).slice(2, 9);

export function newBlock(kind: DataKind, zone: string): DataBlock {
  const k = kindInfo(kind);
  return {
    id: uid(), kind, title: k.title(zone), sub: k.sub, rows: [], wide: k.wide, look: k.look, source: "",
    text: kind === "text" ? "Visitez toujours le logement avant de payer. Demandez le reçu et le contrat de bail. Sur Moboo.ci, scannez le QR code de l’annonce pour voir toutes les photos et contacter directement l’annonceur." : "",
    param: kind === "invest" ? 50 : undefined,
  };
}

/** Sections proposées par défaut pour une page de chiffres. */
export const DEFAULT_DATA_PAGES: DataKind[][] = [
  ["kpis", "rentTypes", "compare", "saleTypes"],
  ["nightly", "invest", "trend", "text"],
  ["quartiers", "land"],
  ["text"],
];

/** Nombre lu dans une valeur affichée (« 120 000 FCFA », « 1,2 M ») pour la longueur des barres. */
export function numOf(v: string): number {
  const s = String(v ?? "").replace(/\s| /g, "").replace(",", ".");
  const m = s.match(/(\d+(?:\.\d+)?)(M)?/i);
  if (!m) return 0;
  return Number(m[1]) * (m[2] ? 1_000_000 : 1);
}

/** Ordre des pages d'un livret plié (cahier piqué) : pour chaque feuille, [recto gauche, recto droit], [verso gauche, verso droit]. */
export function foldOrder(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n / 4; i++) {
    out.push([n - 2 * i, 1 + 2 * i]);
    out.push([2 + 2 * i, n - 1 - 2 * i]);
  }
  return out;
}
