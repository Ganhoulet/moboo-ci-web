import Link from "next/link";
import { getSummary } from "./data";
import { Amount, Kpi, PeriodBar, StatusBadge, dateOnly, dateTime, day, entryHref, fcfa, periodPresets } from "./ui";

export const dynamic = "force-dynamic";

/** Finances → Tableau de bord : ce qui est entré, sorti, gagné et retenu sur la période. */
export default async function FinancesDashboard({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const def = periodPresets()[0];
  const from = searchParams.from || def.from;
  const to = searchParams.to || def.to;
  const s = await getSummary({ from, to });
  if (!s) return <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">Finances indisponibles pour le moment.</p>;
  const t = s.totals;
  const max = Math.max(1, ...s.parJour.map((d) => Math.max(d.encaisse, d.reverse)));
  const journal = (extra: Record<string, string> = {}) => `/admin/finances/journal?${new URLSearchParams({ from, to, ...extra })}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Finances</h1>
          <p className="text-sm text-muted">Tout l’argent qui passe par Moboo (Jèko, Money Fusion), du {dateOnly(s.from)} au {dateOnly(s.to)}.</p>
        </div>
        <div className="flex gap-2">
          <Link href={journal()} className="rounded-md bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Journal des paiements</Link>
          <a href={`/admin/finances/export?${new URLSearchParams({ from, to })}`} className="rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">Export comptable (Excel)</a>
        </div>
      </div>

      <PeriodBar base="/admin/finances" from={day(s.from)} to={day(s.to)} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Encaissé" value={fcfa(t.encaisse)} hint={`${t.nbPayes} opération(s) payée(s)`} tone="green" />
        <Kpi label="Chiffre d’affaires Moboo" value={fcfa(t.chiffreAffaires)} hint="Abonnements, forfaits, factures et commissions" />
        <Kpi label="Reversé aux propriétaires" value={fcfa(t.reverse)} tone="red" />
        <Kpi label="Frais des prestataires" value={fcfa(t.frais)} hint={t.fraisInconnus ? `${t.fraisInconnus} paiement(s) sans frais connus (Money Fusion)` : "Jèko : 1,5 % par opération"} tone="amber" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Argent de tiers reçu</p>
          <p className="mt-1 text-xl font-extrabold text-ink">{fcfa(t.argentTiers)}</p>
          <p className="mt-1 text-xs text-muted">Acomptes, charges et loyers encaissés pour le compte d’autres personnes. Ce n’est pas du chiffre d’affaires : seule la commission l’est.</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Retenu en séquestre aujourd’hui</p>
          <p className="mt-1 text-xl font-extrabold text-ink">{fcfa(s.sequestre.montant)}</p>
          <p className="mt-1 text-xs text-muted">{s.sequestre.nb} acompte(s) en attente de l’arrivée du voyageur ou de l’événement.</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Versements à faire</p>
          <p className="mt-1 text-xl font-extrabold text-ink">{fcfa(s.sequestre.versementsAFaire)}</p>
          <p className="mt-1 text-xs text-muted">{s.sequestre.nbVersementsAFaire} propriétaire(s) à payer. {t.nbEnAttente ? <Link href={journal({ statut: "en_attente" })} className="font-semibold text-brand-800 hover:underline">{t.nbEnAttente} paiement(s) en attente</Link> : null}</p>
        </div>
      </div>

      <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-ink">Jour par jour</h2>
          <p className="flex gap-3 text-xs text-muted"><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />Encaissé</span><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-red-400" />Reversé</span></p>
        </div>
        {s.parJour.length ? (
          <div className="flex h-40 items-end gap-1 overflow-x-auto">
            {s.parJour.map((d) => (
              <div key={d.jour} className="flex min-w-[18px] flex-1 flex-col items-center gap-1" title={`${d.jour.split("-").reverse().join("/")} · encaissé ${fcfa(d.encaisse)} · reversé ${fcfa(d.reverse)}`}>
                <div className="flex h-32 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 rounded-t bg-emerald-500" style={{ height: `${(d.encaisse / max) * 100}%` }} />
                  <div className="w-1/2 rounded-t bg-red-400" style={{ height: `${(d.reverse / max) * 100}%` }} />
                </div>
                <span className="text-[10px] text-muted">{d.jour.slice(8, 10)}</span>
              </div>
            ))}
          </div>
        ) : <p className="py-8 text-center text-sm text-muted">Aucun paiement sur la période.</p>}
      </div>

      <div className="grid gap-3 2xl:grid-cols-2">
        {[{ title: "Par produit", rows: t.parProduit }, { title: "Par prestataire", rows: t.parPrestataire }].map((b) => (
          <div key={b.title} className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
            <h2 className="border-b border-slate-100 px-4 py-3 font-bold text-ink">{b.title}</h2>
            {b.rows.length ? (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted"><tr><th className="px-4 py-2">Libellé</th><th className="px-4 py-2 text-right">Opérations</th><th className="px-4 py-2 text-right">Entrées</th><th className="px-4 py-2 text-right">Sorties</th><th className="px-4 py-2 text-right">Dont Moboo</th><th className="px-4 py-2 text-right">Frais</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {b.rows.map((g) => (
                    <tr key={g.label}><td className="px-4 py-2 font-semibold text-ink">{g.label}</td><td className="px-4 py-2 text-right">{g.count}</td><td className="whitespace-nowrap px-4 py-2 text-right text-emerald-700">{g.entrees ? fcfa(g.entrees) : "—"}</td><td className="whitespace-nowrap px-4 py-2 text-right text-red-700">{g.sorties ? fcfa(g.sorties) : "—"}</td><td className="whitespace-nowrap px-4 py-2 text-right">{g.commission ? fcfa(g.commission) : "—"}</td><td className="whitespace-nowrap px-4 py-2 text-right">{g.frais ? fcfa(g.frais) : "—"}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="p-6 text-center text-sm text-muted">Rien sur la période.</p>}
          </div>
        ))}
      </div>

      <div className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="font-bold text-ink">Derniers mouvements</h2>
          <Link href={journal()} className="text-sm font-semibold text-brand-800 hover:underline">Tout voir →</Link>
        </div>
        {s.recents.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {s.recents.map((r) => (
              <li key={r.key}>
                <Link href={entryHref(r)} className="flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <span className="w-32 shrink-0 text-xs text-muted">{dateTime(r.date)}</span>
                  <span className="min-w-0 flex-1"><span className="font-semibold text-ink">{r.contrepartie}</span> <span className="text-muted">· {r.produit}</span></span>
                  <span className="text-xs text-muted">{r.prestataire}</span>
                  <StatusBadge statut={r.statut} />
                  <Amount row={r} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="p-6 text-center text-sm text-muted">Aucun mouvement.</p>}
      </div>
    </div>
  );
}
