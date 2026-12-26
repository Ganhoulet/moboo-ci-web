import Link from "next/link";
import { getSubscriptions } from "../data";
import { dateOnly, fcfa } from "../ui";

export const dynamic = "force-dynamic";

const TABS = [["", "Tous"], ["actif", "Actifs"], ["essai", "En essai"], ["expiré", "Expirés"], ["annulé", "Annulés"]] as const;
const CLS: Record<string, string> = { actif: "bg-emerald-100 text-emerald-800", essai: "bg-sky-100 text-sky-800", "expiré": "bg-slate-100 text-slate-600", "annulé": "bg-red-100 text-red-800" };

/** Finances → Abonnements et forfaits : qui a quoi, depuis quand, jusqu'à quand. */
export default async function FinanceSubscriptions({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const statut = searchParams.statut ?? "";
  const q = searchParams.q ?? "";
  const d = await getSubscriptions({ statut, q });
  const href = (over: Record<string, string | undefined>) => {
    const qs = new URLSearchParams(Object.entries({ statut, q, ...over }).filter(([, v]) => v) as [string, string][]).toString();
    return `/admin/finances/abonnements${qs ? `?${qs}` : ""}`;
  };
  const all = Object.values(d?.counts ?? {}).reduce((s, n) => s + n, 0);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Abonnements et forfaits</h1>
        <p className="text-sm text-muted">Moboo Resi et Event, forfaits moboo.ci et Moboo Pro. Le détail de chaque paiement est dans le <Link href="/admin/finances/journal" className="font-semibold text-brand-800 hover:underline">journal</Link>. Pour activer un forfait <strong>1 an</strong> : <Link href="/admin/utilisateurs" className="font-semibold text-brand-800 hover:underline">fiche du client</Link> → Forfaits → « Activer 1 an ».</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {TABS.map(([k, label]) => (
          <Link key={k} href={href({ statut: k || undefined })}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + (statut === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>
            {label} <span className="opacity-70">({k ? d?.counts[k] ?? 0 : all})</span>
          </Link>
        ))}
        <form action="/admin/finances/abonnements" className="ml-auto flex gap-2">
          {statut ? <input type="hidden" name="statut" value={statut} /> : null}
          <input name="q" defaultValue={q} placeholder="Client, téléphone, forfait…" className="input w-56 py-1.5 text-sm" />
          <button className="rounded-md bg-white px-3 text-sm font-semibold ring-1 ring-slate-300">Rechercher</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        {d?.items.length ? (
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="border-b border-slate-200 text-left">
              <tr><th className="px-4 py-3">Client</th><th className="px-4 py-3">Application</th><th className="px-4 py-3">Forfait</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Début</th><th className="px-4 py-3">Fin</th><th className="px-4 py-3">Dernier paiement</th><th className="px-4 py-3 text-right">Montant</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.items.map((x) => (
                <tr key={x.key}>
                  <td className="px-4 py-2.5"><p className="font-semibold text-ink">{x.client}</p>{x.telephone ? <p className="text-xs text-muted">{x.telephone}</p> : null}</td>
                  <td className="px-4 py-2.5">{x.app}</td>
                  <td className="px-4 py-2.5">{x.forfait}</td>
                  <td className="px-4 py-2.5"><span className={"rounded px-2 py-0.5 text-xs font-bold " + (CLS[x.statut] ?? "bg-slate-100 text-slate-600")}>{x.statut}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{dateOnly(x.debut)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-ink">{dateOnly(x.fin)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{dateOnly(x.dernierPaiement)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">{x.montant == null ? "—" : fcfa(x.montant)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="p-8 text-center text-sm text-muted">{d ? "Aucun abonnement pour ces critères." : "Liste indisponible pour le moment."}</p>}
      </div>
    </div>
  );
}
