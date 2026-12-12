/** Formules d'un logement réglées par l'hôte dans Moboo Resi (journée, demi-journée, nuitée spéciale). */
export type Formula = { id: string; name: string; price: number; mode: "DAY" | "NIGHT"; from?: string | null; to?: string | null; hours?: string };

/** Formules affichables : nom et prix présents (le moteur vérifie à nouveau à la réservation). */
export function formulasOf(raw: unknown): Formula[] {
  return (Array.isArray(raw) ? raw : []).filter((t) => t && typeof t === "object" && t.id && t.name && Number(t.price) > 0)
    .map((t) => ({ ...t, price: Number(t.price), mode: t.mode === "DAY" ? "DAY" : "NIGHT" }));
}

/** « Journée (8 h – 18 h) : 15 000 F » */
export function formulaText(f: Formula, format: (n: number) => string) {
  return `${f.name}${f.hours ? ` (${f.hours})` : ""} : ${format(f.price)}${f.mode === "NIGHT" ? " / nuit" : ""}`;
}
