/** Fautes courantes des titres repris de l'ancien site (« Residence meublée », « Appartements meublées »). */
export const tidyTitle = <T extends string | null | undefined>(t: T): T =>
  (typeof t === "string"
    ? t.replace(/\bResidence(s?)(?![\p{L}])/gu, "Résidence$1").replace(/\b(Appartements?|Studios?)(\s+)meublée(s?)(?![\p{L}])/giu, "$1$2meublé$3").replace(/\bGrand Bassam\b/g, "Grand-Bassam").replace(/\bSan P[eé]dro\b/g, "San-Pédro").replace(/\bPort Bou[eë]t(?![\p{L}])/gu, "Port-Bouët").replace(/Moboo \.ci/g, "Moboo.ci")
      .replace(/\s{2,}/g, " ").trim()
    : t) as T;
