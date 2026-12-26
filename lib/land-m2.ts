// Prix du terrain au m² : phrase de résumé. Fonction pure, testée dans tests/land-m2.test.mjs.
export interface LandM2Row { zone: string; slug: string; median: number; p25: number; p75: number; count: number }

const f = (n: number) => `${Math.round(n).toLocaleString("fr-FR").replace(/\s/g, " ")} FCFA`;

/** « Le terrain se vend autour de 130 000 FCFA le m² à Cocody, 62 500 FCFA à Grand-Bassam et 26 000 FCFA à Songon. » */
export function landSummary(items: LandM2Row[]): string {
  const p = items.slice(0, 3).map((r, i) => `${f(r.median)}${i ? "" : " le m²"} à ${r.zone}`);
  return p.length ? `Le terrain se vend autour de ${p.length > 1 ? `${p.slice(0, -1).join(", ")} et ${p[p.length - 1]}` : p[0]}.` : "";
}
