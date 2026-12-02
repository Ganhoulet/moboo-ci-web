import Link from "next/link";
import { getEntry } from "../../../data";
import { Amount, StatusBadge, dateTime, fcfa } from "../../../ui";

export const dynamic = "force-dynamic";

/** Finances → fiche d'un paiement : toutes les informations et l'historique horodaté. */
export default async function FinanceEntry({ params }: { params: { source: string; id: string } }) {
  const e = await getEntry(params.source, params.id);
  if (!e) return (
    <div className="space-y-3">
      <Link href="/admin/finances/journal" className="text-sm font-semibold text-brand-800 hover:underline">← Journal des paiements</Link>
      <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">Paiement introuvable.</p>
    </div>
  );
  const r = e.row;
  const lines: [string, React.ReactNode][] = [
    ["Sens", r.sens === "entree" ? "Entrée d’argent" : "Sortie d’argent"],
    ["Nature", r.categorie === "moboo" ? "Revenu Moboo" : "Argent de tiers (seule la commission revient à Moboo)"],
    ["Produit", `${r.produit} · ${r.app}`],
    ["Libellé", r.libelle],
    [r.sens === "entree" ? "Client" : "Bénéficiaire", <>{r.contrepartie}{r.telephone ? <span className="text-muted"> · {r.telephone}</span> : null}</>],
    ["Montant", <Amount key="m" row={r} />],
    ["Part Moboo", r.commission ? fcfa(r.commission) : "—"],
    ["Frais du prestataire", r.frais == null ? "Non communiqués" : fcfa(r.frais)],
    ["Net après frais", r.net == null ? "—" : fcfa(r.net)],
    ["Prestataire", r.prestataire],
    ["Moyen de paiement", r.moyen ?? "—"],
    ["Référence chez le prestataire", <span key="ref" className="break-all font-mono text-xs">{r.reference ?? "—"}</span>],
    ["Créé le", dateTime(r.createdAt)],
    ["Payé le", dateTime(r.paidAt)],
    ["Statut", <StatusBadge key="s" statut={r.statut} />],
    ["Identifiant Moboo", <span key="id" className="font-mono text-xs">{r.key}</span>],
  ];
  return (
    <div className="space-y-4">
      <Link href="/admin/finances/journal" className="text-sm font-semibold text-brand-800 hover:underline">← Journal des paiements</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">{r.produit}</h1>
          <p className="text-sm text-muted">{r.libelle}</p>
        </div>
        <div className="text-right"><p className="text-2xl"><Amount row={r} /></p>{r.test ? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-800">TEST : hors chiffre d’affaires</span> : null}</div>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <dl className="divide-y divide-slate-100 rounded-lg bg-white text-sm shadow-sm ring-1 ring-slate-200 lg:col-span-3">
          {lines.map(([k, v]) => (
            <div key={k} className="grid grid-cols-5 gap-3 px-4 py-2.5"><dt className="col-span-2 text-muted">{k}</dt><dd className="col-span-3 text-ink">{v}</dd></div>
          ))}
        </dl>
        <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
          <h2 className="mb-3 font-bold text-ink">Historique</h2>
          <ol className="relative space-y-4 border-l-2 border-slate-200 pl-4">
            {e.events.map((ev, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full bg-brand-700 ring-2 ring-white" />
                <p className="text-xs text-muted">{dateTime(ev.at)}</p>
                <p className="text-sm text-ink">{ev.label}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
