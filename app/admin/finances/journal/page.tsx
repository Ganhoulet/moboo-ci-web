import Link from "next/link";
import { getJournal } from "../data";
import { Amount, PeriodBar, STATUT, StatusBadge, dateTime, day, entryHref, fcfa, periodPresets } from "../ui";

export const dynamic = "force-dynamic";

const SENS = [["", "Tout"], ["entree", "Entrées"], ["sortie", "Sorties"]] as const;
const KEYS = ["from", "to", "sens", "produit", "prestataire", "statut", "categorie", "q"] as const;

/** Finances → Journal : chaque paiement entrant ou sortant, filtrable et exportable. */
export default async function FinanceJournal({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const def = periodPresets()[0];
  const p: Record<string, string | undefined> = Object.fromEntries(KEYS.map((k) => [k, searchParams[k]]));
  p.from ||= def.from; p.to ||= def.to;
  const page = Number(searchParams.page) || 1;
  const j = await getJournal({ ...p, page: String(page) });
  const href = (over: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams(Object.entries({ ...p, page: undefined, ...over } as Record<string, string | number | undefined>).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString();
    return `/admin/finances/journal${qs ? `?${qs}` : ""}`;
  };
  const exportHref = `/admin/finances/export?${new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][])}`;
  const pages = j ? Math.max(1, Math.ceil(j.total / j.perPage)) : 1;
  const t = j?.totals;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Journal des paiements</h1>
          <p className="text-sm text-muted">Entrées et sorties d’argent, heure d’Abidjan. {j ? `${j.total} ligne(s).` : ""}</p>
        </div>
        <a href={exportHref} className="rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">Exporter ces lignes (Excel)</a>
      </div>

      <PeriodBar base="/admin/finances/journal" from={j ? day(j.from) : p.from!} to={j ? day(j.to) : p.to!} extra={{ ...p, from: undefined, to: undefined }} />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {SENS.map(([k, label]) => (
          <Link key={k} href={href({ sens: k || undefined })}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + ((p.sens ?? "") === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>{label}</Link>
        ))}
        <form action="/admin/finances/journal" className="ml-auto flex flex-wrap items-center gap-2">
          <input type="hidden" name="from" value={p.from} /><input type="hidden" name="to" value={p.to} />
          {p.sens ? <input type="hidden" name="sens" value={p.sens} /> : null}
          <select name="produit" defaultValue={p.produit ?? ""} className="input w-auto py-1.5 text-sm">
            <option value="">Tous les produits</option>
            {j?.filters.produits.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select name="prestataire" defaultValue={p.prestataire ?? ""} className="input w-auto py-1.5 text-sm">
            <option value="">Tous les prestataires</option>
            {j?.filters.prestataires.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select name="statut" defaultValue={p.statut ?? ""} className="input w-auto py-1.5 text-sm">
            <option value="">Tous les statuts</option>
            {Object.entries(STATUT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select name="categorie" defaultValue={p.categorie ?? ""} className="input w-auto py-1.5 text-sm">
            <option value="">Toute nature</option>
            <option value="moboo">Revenu Moboo</option>
            <option value="tiers">Argent de tiers</option>
          </select>
          <input name="q" defaultValue={p.q ?? ""} placeholder="Nom, téléphone, référence…" className="input w-52 py-1.5 text-sm" />
          <button className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300">Filtrer</button>
        </form>
      </div>

      {t ? (
        <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-lg bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-slate-200">
          <span>Encaissé : <strong className="text-emerald-700">{fcfa(t.encaisse)}</strong></span>
          <span>Reversé : <strong className="text-red-700">{fcfa(t.reverse)}</strong></span>
          <span>Chiffre d’affaires Moboo : <strong className="text-ink">{fcfa(t.chiffreAffaires)}</strong></span>
          <span>Frais : <strong className="text-amber-700">{fcfa(t.frais)}</strong></span>
          <span className="text-muted">Totaux des lignes payées, hors tests.</span>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        {j?.items.length ? (
          <table className="w-full min-w-[72rem] text-sm">
            <thead className="border-b border-slate-200 text-left">
              <tr>
                <th className="px-3 py-3">Date et heure</th><th className="px-3 py-3">Client / bénéficiaire</th><th className="px-3 py-3">Produit</th>
                <th className="px-3 py-3 text-right">Montant</th><th className="px-3 py-3 text-right">Moboo</th><th className="px-3 py-3 text-right">Frais</th>
                <th className="px-3 py-3">Prestataire</th><th className="px-3 py-3">Référence</th><th className="px-3 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {j.items.map((r) => (
                <tr key={r.key} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-3 py-2.5"><Link href={entryHref(r)} className="font-semibold text-brand-800 hover:underline">{dateTime(r.date)}</Link></td>
                  <td className="px-3 py-2.5"><p className="font-semibold text-ink">{r.contrepartie}</p>{r.telephone ? <p className="text-xs text-muted">{r.telephone}</p> : null}</td>
                  <td className="px-3 py-2.5"><p>{r.produit}{r.test ? <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">TEST</span> : null}</p><p className="text-xs text-muted">{r.libelle}</p></td>
                  <td className="px-3 py-2.5 text-right"><Amount row={r} /></td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">{r.commission ? fcfa(r.commission) : "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">{r.frais == null ? <span className="text-muted">?</span> : fcfa(r.frais)}</td>
                  <td className="px-3 py-2.5"><p>{r.prestataire}</p>{r.moyen ? <p className="text-xs text-muted">{r.moyen}</p> : null}</td>
                  <td className="max-w-[10rem] truncate px-3 py-2.5 font-mono text-xs text-muted" title={r.reference ?? ""}>{r.reference ?? "—"}</td>
                  <td className="px-3 py-2.5"><StatusBadge statut={r.statut} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="p-8 text-center text-sm text-muted">{j ? "Aucun paiement pour ces critères." : "Journal indisponible pour le moment."}</p>}
      </div>

      {pages > 1 ? (
        <div className="flex justify-center gap-2 text-sm">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="rounded bg-white px-3 py-1.5 ring-1 ring-slate-200">← Précédent</Link> : null}
          <span className="px-2 py-1.5 text-muted">Page {page} / {pages}</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="rounded bg-white px-3 py-1.5 ring-1 ring-slate-200">Suivant →</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
