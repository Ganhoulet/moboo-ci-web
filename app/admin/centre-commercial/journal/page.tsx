import Link from "next/link";
import { CATEGORY, fcfa, nb, Unavailable } from "@/components/backoffice/commercial-ui";
import { CHANNEL, when } from "@/app/admin/centre-marketing/campagnes/status";
import { getLog } from "../actions";

export const dynamic = "force-dynamic";

const ST: Record<string, [string, string]> = { sent: ["Envoyé", "bg-slate-100 text-slate-700"], delivered: ["Reçu", "bg-sky-100 text-sky-800"], read: ["Lu", "bg-emerald-100 text-emerald-800"], failed: ["Échec", "bg-red-100 text-red-800"] };
type Q = { canal?: string; statut?: string; q?: string; page?: string };

/** Journal de tous les envois : qui, par quel canal, reçu ou non, coût. */
export default async function Journal({ searchParams: s }: { searchParams: Q }) {
  const d = await getLog({ canal: s.canal, statut: s.statut, q: s.q, page: s.page });
  if (!d) return <Unavailable />;
  const field = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";
  const page = (p: number) => `?${new URLSearchParams(Object.entries({ canal: s.canal, statut: s.statut, q: s.q, page: String(p) }).filter(([, v]) => v) as [string, string][])}`;
  return (
    <div className="space-y-4">
      <form className="grid gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
        <label className="text-xs font-semibold text-slate-600">Canal<select name="canal" defaultValue={s.canal ?? ""} className={field}><option value="">Tous</option><option value="whatsapp">WhatsApp</option><option value="email">E-mail</option><option value="sms">SMS</option></select></label>
        <label className="text-xs font-semibold text-slate-600">État<select name="statut" defaultValue={s.statut ?? ""} className={field}><option value="">Tous</option><option value="sent">Envoyé, sans accusé</option><option value="delivered">Reçu</option><option value="read">Lu</option><option value="failed">Échec</option></select></label>
        <label className="text-xs font-semibold text-slate-600">Numéro ou e-mail<input name="q" defaultValue={s.q ?? ""} placeholder="Au moins 4 chiffres, ou l’e-mail entier" className={field} /></label>
        <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Filtrer</button>
      </form>
      <p className="text-sm text-muted">{nb(d.total)} envoi{d.total > 1 ? "s" : ""}. Les e-mails automatiques (réservations, factures…) ne sont pas comptés ici.</p>
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2">Date</th><th className="px-3 py-2">Canal</th><th className="px-3 py-2">Destinataire</th><th className="px-3 py-2">Message</th><th className="px-3 py-2">État</th><th className="px-4 py-2 text-right">Coût</th></tr></thead>
          <tbody>
            {d.rows.map((r) => {
              const [l, cls] = ST[r.status] ?? ST.sent;
              return (
                <tr key={r.id} className="border-t border-slate-100 align-top">
                  <td className="whitespace-nowrap px-4 py-2 text-xs text-muted">{when(r.at)}</td>
                  <td className="px-3 py-2">{CHANNEL[r.channel]}{r.category ? <span className="block text-xs text-muted">{CATEGORY[r.category] ?? r.category}</span> : null}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.to}</td>
                  <td className="px-3 py-2">{r.campaignId ? <Link href={`/admin/centre-marketing/campagnes/${r.campaignId}`} className="font-semibold text-brand-800 hover:underline">{r.label}</Link> : r.label}{r.template ? <code className="block text-xs text-muted">{r.template}</code> : null}</td>
                  <td className="px-3 py-2"><span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + cls}>{l}</span>{r.error ? <span className="mt-0.5 block max-w-xs text-xs text-red-700">{r.error}</span> : null}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{r.channel === "email" ? "Gratuit" : fcfa(r.cost)}</td>
                </tr>
              );
            })}
            {!d.rows.length ? <tr><td colSpan={6} className="p-6 text-center text-muted">Aucun envoi trouvé.</td></tr> : null}
          </tbody>
        </table>
      </div>
      {d.pages > 1 ? <div className="flex items-center justify-between text-sm"><span>{d.page > 1 ? <Link href={page(d.page - 1)} className="font-semibold text-brand-800">← Plus récents</Link> : null}</span><span className="text-muted">Page {d.page} sur {d.pages}</span><span>{d.page < d.pages ? <Link href={page(d.page + 1)} className="font-semibold text-brand-800">Plus anciens →</Link> : null}</span></div> : null}
    </div>
  );
}
