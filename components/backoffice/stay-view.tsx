import Link from "next/link";
import { fcfa } from "@/components/booking-ui";
import { ActorPill } from "@/components/backoffice/booking-history";
import { StayActionsPanel } from "@/components/backoffice/stay-actions-panel";
import type { StayDetail } from "@/app/admin/reservations/stay-actions";


const STATUS: Record<string, string> = { PENDING: "En attente", CONFIRMED: "Confirmée (payée)", CHECKED_IN: "Voyageur arrivé", CHECKED_OUT: "Terminée", CANCELLED: "Annulée", NO_SHOW: "Client non présenté" };
const PAYOUT: Record<string, string> = { PENDING: "à reverser", PAID: "reversé", FAILED: "échec", DISPUTED: "gelé (litige)", REVIEW: "à vérifier" };
const CH: Record<string, string> = { WHATSAPP: "WhatsApp", SMS: "SMS", EMAIL: "E-mail", PUSH: "Notification" };
const day = (d: string) => new Date(d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const when = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
const isoIn = (s: string) => s.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, (m) => when(m));

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200"><h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{title}</h2>{children}</section>;
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4 py-1 text-sm"><span className="text-muted">{k}</span><span className="text-right font-medium text-ink">{v}</span></div>;
}

/** Fiche d'un séjour Moboo.ci dans le back-office. */
export function StayView({ s, review }: { s: StayDetail; review?: React.ReactNode }) {
  const m = s.money;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/reservations?kind=stay" className="text-sm text-brand-800 hover:underline">← Réservations</Link>
          <h1 className="font-display text-2xl font-extrabold text-ink">{s.place.name}{s.place.apartment ? ` · ${s.place.apartment}` : ""}</h1>
          <p className="text-sm text-muted">{s.ref} · {STATUS[s.status] ?? s.status} · {s.formula ? `${day(s.checkIn)} (${s.formula}, ` : `${day(s.checkIn)} → ${day(s.checkOut)} (${s.nights} nuit${s.nights > 1 ? "s" : ""}, `}{s.persons} pers.){s.expectedArrivalTime ? ` · arrivée vers ${s.expectedArrivalTime}` : ""}</p>
        </div>
        {s.dispute ? <Link href={`/admin/litiges/${s.dispute.id}`} className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-800">Litige {s.dispute.number}</Link> : null}
      </div>

      {s.replyDeadline ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">L’hôte doit répondre avant le <b>{when(s.replyDeadline)}</b>. {s.autoCancel === false ? "Passé ce délai, la demande reste en attente : appelez l’hôte, puis confirmez ou refusez." : "Sans réponse, la demande est annulée et le voyageur reçoit 3 logements libres."}</p> : null}
      {s.cancellationReason && s.status === "CANCELLED" ? <p className="rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">Motif d’annulation : {s.cancellationReason}</p> : null}
      {m.blocked ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">Reversement bloqué : {m.blocked}</p> : null}

      <Card title="Étapes">
        <ol className="grid gap-3 sm:grid-cols-5">
          {s.steps.map((st) => (
            <li key={st.key} className={"rounded-md p-3 text-sm ring-1 " + (st.done ? "bg-emerald-50 ring-emerald-200" : "bg-slate-50 ring-slate-200")}>
              <span className={"font-semibold " + (st.done ? "text-emerald-800" : "text-slate-500")}>{st.done ? "✓ " : ""}{st.label}</span>
              {st.at ? <span className="block text-xs text-muted">{when(st.at)}</span> : null}
              {st.note ? <span className="block text-xs text-slate-600">{isoIn(st.note)}</span> : null}
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Argent">
          <Row k="Total du séjour" v={fcfa(m.total)} />
          <Row k={s.payMode === "full" ? "Payé en ligne (totalité)" : "Acompte en ligne"} v={fcfa(m.deposit)} />
          <Row k="Reste à payer sur place" v={fcfa(m.balanceOnSite)} />
          <Row k="Commission Moboo" v={fcfa(m.commission)} />
          <Row k="Part de l’hôte (en ligne)" v={fcfa(m.hostPart)} />
          {m.refunded ? <Row k="Remboursé" v={fcfa(m.refunded)} /> : null}
          {m.escrow ? <Row k="Séquestre" v={`${m.escrow.status} · ${PAYOUT[m.escrow.payoutStatus] ?? m.escrow.payoutStatus}`} /> : <Row k="Séquestre" v="aucun paiement" />}
          {m.escrow?.payoutRef ? <Row k="Référence du reversement" v={m.escrow.payoutRef} /> : null}
          {s.place.caution ? <Row k="Caution demandée sur place" v={fcfa(s.place.caution)} /> : null}
        </Card>
        <Card title="Voyageur">
          <Row k="Nom" v={s.guest.name || "—"} />
          <Row k="Téléphone" v={s.guest.phone ? <a href={`tel:${s.guest.phone}`} className="text-brand-800 hover:underline">{s.guest.phone}</a> : "—"} />
          {s.guest.email ? <Row k="E-mail" v={s.guest.email} /> : null}
          {s.beneficiary ? <Row k="Séjourne" v={`${s.beneficiary.name}${s.beneficiary.phone ? ` · ${s.beneficiary.phone}` : ""}`} /> : null}
        </Card>
        <Card title="Hôte">
          <Row k="Compte" v={s.host.org} />
          {s.host.manager ? <Row k="Gérant" v={`${s.host.manager.name}${s.host.manager.phone ? ` · ${s.host.manager.phone}` : ""}`} /> : null}
          <Row k="Téléphone" v={s.host.phone ?? "—"} />
          <Row k="Numéro de paiement" v={s.host.payout ? `${s.host.payout.method ?? ""} ${s.host.payout.number}${s.host.payout.name ? ` (${s.host.payout.name})` : ""}` : <span className="text-rose-700">manquant</span>} />
          {s.place.caretaker ? <Row k="Gardien" v={`${s.place.caretaker.name ?? ""} ${s.place.caretaker.phone}`} /> : null}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Actions de l’équipe">
          <StayActionsPanel id={s.id} actions={s.actions} />
          {review ? <div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Avis du client</p>{review}</div> : null}
        </Card>
        <Card title="Historique">
          {s.history?.length ? (
            <ol className="space-y-2.5 text-sm">
              {s.history.map((h) => (
                <li key={h.id} className="border-l-2 border-slate-200 pl-3">
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted">{when(h.at)} <ActorPill actor={h.actor} label={h.actorLabel} /></span>
                  <span className="block font-medium text-ink">{h.label}{h.amount ? ` · ${fcfa(h.amount)}` : ""}</span>
                  {h.detail ? <span className="block text-xs text-slate-600">Motif : {h.detail}</span> : null}
                </li>
              ))}
            </ol>
          ) : s.journal.length ? <ul className="space-y-1.5 text-sm">{s.journal.map((j) => <li key={j.id}><span className="text-xs text-muted">{when(j.at)}{j.by ? ` · ${j.by}` : ""}</span><span className="block text-ink">{j.summary}</span></li>)}</ul> : <p className="text-sm text-muted">Rien à afficher pour l’instant.</p>}
        </Card>
      </div>

      <Card title="Messages envoyés">
        {s.messages.length ? (
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {s.messages.map((x) => (
                <tr key={x.id}><td className="py-1.5 pr-3 text-xs text-muted whitespace-nowrap">{when(x.createdAt)}</td><td className="py-1.5 pr-3">{x.label}</td><td className="py-1.5 pr-3 text-xs">{CH[x.channel] ?? x.channel}</td><td className={"py-1.5 text-xs font-semibold " + (x.status === "sent" ? "text-emerald-700" : "text-rose-700")}>{x.status === "sent" ? "envoyé" : "échec"}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-sm text-muted">Aucun message envoyé.</p>}
      </Card>
    </div>
  );
}
