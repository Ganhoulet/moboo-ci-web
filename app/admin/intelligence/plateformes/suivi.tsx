import type { PlateformesData, Point, Source } from "./actions";

const nb = (n: number) => n.toLocaleString("fr-FR");
const mois = (p: string) => new Date(`${p}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
const ecart = (a: number | null | undefined, b: number | null) => (a && b ? Math.round(((b - a) / a) * 100) : null);

function Prix({ v, avant }: { v: number | null; avant?: number | null }) {
  if (!v) return <>—</>;
  const e = ecart(avant, v);
  return <><span className="whitespace-nowrap">{nb(v)} F</span>{e ? <span className="ml-1 text-xs text-muted max-sm:block">({e > 0 ? "+" : "−"}{Math.abs(e)} %)</span> : null}</>;
}

/** Une ligne par mois, le plus récent en haut. */
function Evolution({ points }: { points: Point[] }) {
  const lignes = [...points].reverse().slice(0, 6);
  return (
    <table className="mt-3 w-full text-sm">
      <thead className="text-left text-xs text-muted"><tr><th className="py-1 font-semibold">Mois</th><th className="py-1 text-right font-semibold">Loyer médian</th><th className="py-1 text-right font-semibold">Vente médiane</th><th className="py-1 text-right font-semibold">Retenues</th></tr></thead>
      <tbody>
        {lignes.map((p, i) => (
          <tr key={p.periode} className="border-t border-slate-100">
            <td className="py-1.5 whitespace-nowrap">{mois(p.periode)}</td>
            <td className="py-1.5 text-right tabular-nums"><Prix v={p.loyer} avant={lignes[i + 1]?.loyer} /></td>
            <td className="py-1.5 text-right tabular-nums"><Prix v={p.vente} avant={lignes[i + 1]?.vente} /></td>
            <td className="py-1.5 text-right tabular-nums">{nb(p.annonces)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Carte({ s, data }: { s: Source; data: PlateformesData }) {
  const der = data.collectes.find((c) => c.source === s.id && c.statut === "ok" && c.declencheur !== "essai");
  const alertes = s.alertes ?? [];
  return (
    <article className="rounded-lg p-4 ring-1 ring-slate-200">
      <h3 className="font-semibold text-ink">{s.nom}</h3>
      <p className="text-xs text-muted">{s.derniereReussie ? `Dernière collecte réussie le ${jour(s.derniereReussie)}` : "Aucune collecte réussie pour l’instant"}</p>
      {der?.lues ? (
        <p className="mt-2 text-sm text-ink">{nb(der.lues)} annonces lues : <b>{nb(der.annonces)} retenues</b>, {nb(der.doublons ?? 0)} déjà comptées ailleurs, {nb(der.ecartees ?? 0)} au prix absurde.</p>
      ) : null}
      {alertes.length ? (
        <ul className="mt-2 space-y-1">
          {alertes.map((a) => (
            <li key={a.texte} className={"rounded-md px-3 py-2 text-sm " + (a.niveau === "grave" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900")}><b>{a.niveau === "grave" ? "À corriger" : "À vérifier"} :</b> {a.texte}</li>
          ))}
        </ul>
      ) : s.derniereReussie && s.actif ? <p className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Rien à signaler.</p> : null}
      {s.evolution?.length ? <Evolution points={s.evolution} /> : null}
    </article>
  );
}

/** Santé de chaque source, d'une collecte à l'autre. Invisible tant que l'API ne fournit pas le suivi. */
export function Suivi({ data }: { data: PlateformesData }) {
  if (!data.sources.some((s) => s.alertes)) return null;
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-bold text-ink">Suivi de la collecte</h2>
      <p className="mb-3 max-w-3xl text-xs text-muted">Une annonce présente sur deux sites, ou déjà publiée chez Moboo, ne compte qu’une fois. Les prix absurdes (zéro en trop, 111 111 F…) sont mis à l’écart. « Retenues » : annonces qui entrent vraiment dans les chiffres.</p>
      <div className="grid gap-3 lg:grid-cols-2">{data.sources.map((s) => <Carte key={s.id} s={s} data={data} />)}</div>
    </section>
  );
}
