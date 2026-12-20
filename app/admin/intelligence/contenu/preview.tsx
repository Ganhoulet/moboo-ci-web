import { Fc, pct } from "../types";
import { hex, type Bloc } from "./types";

function Courbe({ serie, couleur }: { serie: { jour: string; valeur: number }[]; couleur: string }) {
  if (serie.length < 2) return <p className="rounded-md bg-slate-50 p-3 text-xs text-muted">Pas encore assez de relevés pour tracer cette courbe.</p>;
  const v = serie.map((p) => p.valeur), min = Math.min(...v), max = Math.max(...v), t = serie.map((p) => Date.parse(p.jour));
  const pts = serie.map((p, i) => `${((t[i] - t[0]) / (t[t.length - 1] - t[0] || 1)) * 300},${max === min ? 40 : 75 - ((p.valeur - min) / (max - min)) * 70}`).join(" ");
  const d = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div>
      <p className="text-lg font-extrabold" style={{ color: couleur }}>{Fc(v[v.length - 1])} <span className="text-xs text-slate-600">{pct(((v[v.length - 1] - v[0]) / v[0]) * 100)} sur la période</span></p>
      <svg viewBox="0 0 300 80" className="mt-1 h-20 w-full" preserveAspectRatio="none" role="img" aria-label="Courbe des prix"><polyline points={pts} fill="none" stroke={couleur} strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
      <p className="flex justify-between text-[11px] text-muted"><span>{d(serie[0].jour)}</span><span>{d(serie[serie.length - 1].jour)}</span></p>
    </div>
  );
}

/** Aperçu d'un bloc, proche de son rendu dans Moboo Pro. */
export function BlocPreview({ b }: { b: Pick<Bloc, "type" | "titre" | "texte" | "image" | "lien" | "lienLibelle" | "valeur" | "sous" | "variation" | "couleur" | "legende" | "serie"> }) {
  const c = hex(b.couleur);
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200" style={{ borderLeft: `4px solid ${c}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {b.image ? <img src={b.image} alt="" className="h-36 w-full object-cover" /> : null}
      <div className="space-y-1.5 p-3.5">
        <p className="text-[15px] font-extrabold text-ink">{b.titre || "Titre du bloc"}</p>
        {b.type === "chiffre" ? (
          <div>
            <p className="text-2xl font-extrabold" style={{ color: c }}>{b.valeur || "—"} {b.variation != null && !Number.isNaN(b.variation) ? <span className={"text-sm " + (b.variation > 0 ? "text-emerald-700" : b.variation < 0 ? "text-red-700" : "text-slate-600")}>{pct(b.variation)}</span> : null}</p>
            {b.sous ? <p className="text-xs text-muted">{b.sous}</p> : null}
          </div>
        ) : null}
        {b.type === "graphique" ? <>{b.legende ? <p className="text-xs text-muted">{b.legende}</p> : null}{b.serie ? <Courbe serie={b.serie} couleur={c} /> : <p className="rounded-md bg-slate-50 p-3 text-xs text-muted">La courbe s’affichera ici après l’enregistrement.</p>}</> : null}
        {b.texte ? <p className="whitespace-pre-line text-sm text-slate-700">{b.texte}</p> : null}
        {b.lien ? <p className="pt-1 text-sm font-bold" style={{ color: c }}>{b.lienLibelle || "En savoir plus"} →</p> : null}
      </div>
    </div>
  );
}
