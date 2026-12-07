import Link from "next/link";
import { fcfa } from "@/components/booking-ui";
import { ActorPill, typeTone } from "@/components/backoffice/booking-history";
import { getBookingHistory } from "../stay-actions";

export const dynamic = "force-dynamic";

const PERIODS: [string, string][] = [["7", "7 jours"], ["30", "30 jours"], ["90", "3 mois"], ["365", "12 mois"]];
const KINDS: [string, string][] = [["", "Séjours et espaces"], ["stay", "Séjours meublés"], ["event", "Espaces"]];
const ACTORS: [string, string][] = [["", "Tout le monde"], ["client", "Client"], ["hote", "Hôte"], ["equipe", "Équipe Moboo"], ["systeme", "Automatique"]];
const when = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

/** Back-office → Réservations → Historique : tout ce qui s'est passé sur les réservations, et qui l'a fait. */
export default async function BookingHistoryPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const days = searchParams.days ?? "30";
  const kind = searchParams.kind ?? "";
  const type = searchParams.type ?? "";
  const actor = searchParams.actor ?? "";
  const page = Math.max(1, Number(searchParams.page) || 1);
  const data = await getBookingHistory({ days, kind, type, actor, page: String(page) });
  const link = (o: Record<string, string>) => {
    const p = { days, kind, type, actor, ...o };
    return `/admin/reservations/historique?${new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString()}`;
  };
  const chip = (on: boolean) => "rounded-full px-3.5 py-1.5 font-semibold " + (on ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200");

  return (
    <div className="space-y-4">
      <div>
        <Link href="/admin/reservations" className="text-sm text-brand-800 hover:underline">← Réservations</Link>
        <h1 className="font-display text-2xl font-extrabold text-ink">Historique des réservations</h1>
        <p className="text-sm text-muted">Tout ce qui s’est passé sur les réservations : demandes, acceptations, refus, paiements, arrivées, annulations, reversements et litiges, avec la personne qui a agi.</p>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div className="flex flex-wrap gap-3">{PERIODS.map(([k, l]) => <Link key={k} href={link({ days: k, page: "" })} className={days === k ? "font-bold text-ink" : "text-brand-800 hover:underline"}>{l}</Link>)}</div>
        <div className="flex flex-wrap gap-3">{KINDS.map(([k, l]) => <Link key={k || "all"} href={link({ kind: k, page: "" })} className={kind === k ? "font-bold text-ink" : "text-brand-800 hover:underline"}>{l}</Link>)}</div>
        <div className="flex flex-wrap gap-3">{ACTORS.map(([k, l]) => <Link key={k || "all"} href={link({ actor: k, page: "" })} className={actor === k ? "font-bold text-ink" : "text-brand-800 hover:underline"}>{l}</Link>)}</div>
      </div>

      {!data ? <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">L’historique n’a pas pu être chargé. Réessayez dans un instant.</p> : <>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={link({ type: "", page: "" })} className={chip(!type)}>Tout</Link>
          {data.types.map((t) => <Link key={t.key} href={link({ type: t.key, page: "" })} className={chip(type === t.key)}>{t.label} <span className="opacity-70">{t.count}</span></Link>)}
        </div>

        {data.items.length ? (
          <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
            <table className="w-full min-w-[60rem] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-2.5">Date</th><th className="px-2 py-2.5">Ce qui s’est passé</th><th className="px-2 py-2.5">Par</th><th className="px-2 py-2.5">Réservation</th><th className="px-4 py-2.5">Client</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((e) => (
                  <tr key={e.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{when(e.at)}</td>
                    <td className="px-2 py-2.5">
                      <span className={"font-medium " + typeTone(e.type)}>{e.label}{e.amount ? ` · ${fcfa(e.amount)}` : ""}</span>
                      {e.detail ? <span className="block text-xs text-slate-600">Motif : {e.detail}</span> : null}
                    </td>
                    <td className="px-2 py-2.5"><ActorPill actor={e.actor} label={e.actorName || e.actorLabel} /></td>
                    <td className="px-2 py-2.5">
                      {e.booking?.href ? <Link href={e.booking.href} className="font-medium text-ink hover:underline">{e.booking.title}</Link> : <span className="font-medium text-ink">{e.booking?.title ?? "—"}</span>}
                      <span className="block text-xs text-muted">{e.kind === "stay" ? "Séjour" : "Espace"} · {e.booking?.ref}{e.booking?.host ? ` · ${e.booking.host}` : ""}</span>
                    </td>
                    <td className="px-4 py-2.5">{e.booking?.guest || "—"}<span className="block text-xs text-muted">{e.booking?.guestPhone}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">Rien sur cette période avec ces filtres.</p>}

        {data.total > data.perPage ? (
          <div className="flex justify-between text-sm">
            {page > 1 ? <Link href={link({ page: String(page - 1) })} className="text-brand-800 hover:underline">← Plus récent</Link> : <span />}
            {page * data.perPage < data.total ? <Link href={link({ page: String(page + 1) })} className="text-brand-800 hover:underline">Plus ancien →</Link> : null}
          </div>
        ) : null}
      </>}
    </div>
  );
}
