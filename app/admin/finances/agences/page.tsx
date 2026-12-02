import Link from "next/link";
import { getAgencies } from "../data";
import { dateTime, fcfa } from "../ui";
import { AccountEditor, JekoLink, ReverseButton } from "./client";

export const dynamic = "force-dynamic";

const PAYOUT: Record<string, { label: string; cls: string }> = {
  NONE: { label: "Non traité", cls: "bg-slate-100 text-slate-600" },
  OFF: { label: "Reversement désactivé", cls: "bg-slate-100 text-slate-600" },
  PENDING: { label: "À reverser", cls: "bg-amber-100 text-amber-800" },
  NO_ACCOUNT: { label: "Compte de réception manquant", cls: "bg-amber-100 text-amber-800" },
  PROCESSING: { label: "Versement en cours", cls: "bg-sky-100 text-sky-800" },
  PAID: { label: "Reversé", cls: "bg-emerald-100 text-emerald-800" },
  FAILED: { label: "Échec du versement", cls: "bg-red-100 text-red-800" },
  DIRECT: { label: "Payé sur le compte Jèko de l’agence", cls: "bg-emerald-100 text-emerald-800" },
};

/** Finances → Agences : loyers Moboo Pro payés en ligne, reversements et comptes des agences. */
export default async function FinanceAgencies({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const q = searchParams.q ?? "";
  const d = await getAgencies(q);
  const m = d?.modules;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Agences : loyers en ligne</h1>
        <p className="text-sm text-muted">Loyers payés en ligne par les locataires des agences Moboo Pro, reversements et comptes de réception.</p>
      </div>

      {m ? (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Où arrivent les loyers</p>
            <p className="mt-1 font-bold text-ink">{m.collection === "jeko_agence" ? "Compte Jèko de l’agence (si rattachée)" : "Compte Moboo"}</p>
          </div>
          <div className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Reversement automatique</p>
            <p className={"mt-1 font-bold " + (m.enabled ? "text-emerald-700" : "text-slate-500")}>{m.enabled ? "Activé" : "Désactivé"}</p>
            <p className="text-xs text-muted">Commission {m.commissionPercent} % · frais {m.feesPaidBy === "moboo" ? "pris en charge par Moboo" : "déduits du reversement"}</p>
          </div>
          <div className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Comptes Jèko des agences</p>
            <p className={"mt-1 font-bold " + (m.jekoServiceProvider ? "text-emerald-700" : "text-slate-500")}>{m.jekoServiceProvider ? "Rattachement disponible" : "Indisponible (clés Service Provider absentes)"}</p>
          </div>
          <p className="text-xs text-muted md:col-span-3">Ces choix se règlent dans <Link href="/admin/reglages/paymentProvider" className="font-semibold text-brand-800 hover:underline">Réglages → Prestataire de paiement</Link>, groupe « Loyers des agences ». Les loyers passent par Moboo seulement pour les agences basculées sur le domaine « CRM agent » (Moboo Pro → Bascule vers Render).</p>
        </div>
      ) : null}

      <form action="/admin/finances/agences" className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Chercher une agence par son nom…" className="input w-72 py-1.5 text-sm" />
        <button className="rounded-md bg-white px-3 text-sm font-semibold ring-1 ring-slate-300">Rechercher</button>
        {q ? <Link href="/admin/finances/agences" className="self-center text-sm text-muted hover:underline">Effacer</Link> : null}
      </form>

      {d?.items.length ? d.items.map((a) => (
        <div key={a.id} className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
          <div className="grid gap-4 border-b border-slate-100 p-4 lg:grid-cols-4">
            <div>
              <p className="font-bold text-ink">{a.name}</p>
              {a.phone ? <p className="text-xs text-muted">{a.phone}</p> : null}
            </div>
            <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Compte de réception</p><AccountEditor orgId={a.id} compte={a.compte} /></div>
            <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Compte Jèko de l’agence</p><JekoLink orgId={a.id} jeko={a.jeko} available={!!m?.jekoServiceProvider} /></div>
            <div className="text-sm">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Loyers en ligne</p>
              <p>Encaissés : <strong>{fcfa(a.loyers.encaisses)}</strong> <span className="text-muted">({a.loyers.nbEncaisses})</span></p>
              <p>Reversés : <strong className="text-emerald-700">{fcfa(a.loyers.reverses)}</strong></p>
              {a.loyers.direct ? <p>Sur son compte Jèko : <strong>{fcfa(a.loyers.direct)}</strong></p> : null}
              <p>À reverser : <strong className={a.loyers.aReverser ? "text-amber-700" : ""}>{fcfa(a.loyers.aReverser)}</strong> <span className="text-muted">({a.loyers.nbAReverser})</span></p>
            </div>
          </div>
          {a.derniers.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] text-sm">
                <thead className="text-left text-xs text-muted"><tr><th className="px-4 py-2">Payé le</th><th className="px-4 py-2">Loyer</th><th className="px-4 py-2">Locataire</th><th className="px-4 py-2 text-right">Montant</th><th className="px-4 py-2 text-right">Reversé</th><th className="px-4 py-2">Reversement</th><th className="px-4 py-2" /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {a.derniers.map((r) => {
                    const p = PAYOUT[r.payoutStatus] ?? PAYOUT.NONE;
                    return (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap px-4 py-2 text-xs text-muted">{dateTime(r.payeAt)}</td>
                        <td className="px-4 py-2"><Link href={`/admin/finances/paiement/agence/${r.id}`} className="font-semibold text-brand-800 hover:underline">{r.reference}</Link><p className="text-xs text-muted">{r.libelle}</p></td>
                        <td className="px-4 py-2">{r.client ?? "—"}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right font-semibold">{fcfa(r.montant)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right">{r.payoutAmount ? fcfa(r.payoutAmount) : "—"}</td>
                        <td className="px-4 py-2"><span className={"rounded px-2 py-0.5 text-xs font-bold " + p.cls}>{p.label}</span>{r.payoutError ? <p className="mt-0.5 text-[11px] text-red-600">{r.payoutError}</p> : null}</td>
                        <td className="px-4 py-2 text-right">{["NONE", "OFF", "PENDING", "NO_ACCOUNT", "FAILED"].includes(r.payoutStatus) ? <ReverseButton id={r.id} label={r.payoutStatus === "FAILED" ? "Relancer" : "Reverser"} /> : null}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="p-4 text-sm text-muted">Aucun loyer payé en ligne pour cette agence.</p>}
        </div>
      )) : (
        <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">
          {d ? (q ? "Aucune agence ne correspond." : "Aucune agence n’a encore de loyer payé en ligne. Cherchez une agence par son nom pour renseigner son compte ou rattacher son compte Jèko.") : "Liste indisponible pour le moment."}
        </p>
      )}
    </div>
  );
}
