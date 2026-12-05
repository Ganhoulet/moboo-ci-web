import Link from "next/link";
import { fcfa } from "@/components/booking-ui";
import type { StayStats } from "@/app/admin/reservations/stay-actions";

const pct = (n: number | null) => (n == null ? "—" : `${n} %`);
const mins = (n: number | null) => (n == null ? "—" : n < 60 ? `${n} min` : `${Math.round(n / 6) / 10} h`);

/** Chiffres clés des séjours Moboo.ci, hôtes lents et reversements bloqués (back-office → Réservations). */
export function StayStatsPanel({ stats }: { stats: StayStats }) {
  return (
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Séjours Moboo.ci · {stats.days} derniers jours</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {([
            ["Demandes", String(stats.requests), `${stats.expired} sans réponse · ${stats.refused} refusées`],
            ["Taux d’acceptation", pct(stats.acceptanceRate), `${stats.accepted} acceptées`],
            ["Délai de réponse", mins(stats.medianReplyMinutes), "médiane des hôtes"],
            ["Acomptes payés", pct(stats.payRate), `${stats.paid} payés sur ${stats.accepted}`],
            ["Montant réservé", fcfa(stats.bookedAmount), `${stats.noShow} non présentés`],
            ["Commission", fcfa(stats.commission), "sur les séjours payés"],
          ] as const).map(([k, v, sub]) => (
            <div key={k} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200"><p className="text-xs text-muted">{k}</p><p className="font-display text-xl font-extrabold text-ink tabular-nums">{v}</p><p className="text-xs text-muted">{sub}</p></div>
          ))}
        </div>
        {stats.slowHosts.length || stats.blocked.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {stats.slowHosts.length ? (
              <div className="rounded-lg bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
                <p className="font-semibold text-amber-900">Hôtes lents à répondre</p>
                <ul className="mt-1 space-y-0.5 text-amber-900">{stats.slowHosts.map((h) => <li key={h.id}>{h.name} : {h.expired} demande(s) expirée(s) sur {h.requests}{h.medianMinutes != null ? `, répond en ${mins(h.medianMinutes)}` : ""}</li>)}</ul>
              </div>
            ) : null}
            {stats.blocked.length ? (
              <div className="rounded-lg bg-rose-50 p-3 text-sm ring-1 ring-rose-200">
                <p className="font-semibold text-rose-900">Reversements bloqués ({stats.blocked.length})</p>
                <ul className="mt-1 space-y-0.5 text-rose-900">{stats.blocked.slice(0, 8).map((x) => <li key={x.bookingId}><Link href={`/admin/reservations/${x.bookingId}`} className="font-semibold hover:underline">{x.ref}</Link> · {x.host} · {fcfa(x.amount)} : {x.reason}</li>)}</ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
  );
}
