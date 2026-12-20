import Link from "next/link";
import type { ReactNode } from "react";
import { formatXOF } from "@/lib/api";
import type { FicheBooking, FicheMessage, FicheReview, UserActivity } from "@/app/admin/utilisateurs/fiche-actions";
import { Card, Pill, fmtDate, fmtDateTime } from "./ui";

const CHANNEL: Record<string, string> = { whatsapp: "WhatsApp", sms: "SMS", email: "E-mail", push: "Notification" };
const channels = (c: string) => c.split(", ").map((x) => CHANNEL[x] ?? x).join(", ");
const KIND: Record<FicheMessage["kind"], string> = { campaign: "Campagne", journey: "Parcours", nudge: "Relance", message: "Message" };
const STATUS: Record<FicheMessage["status"], [string, string]> = {
  pending: ["pending", "En attente"], sent: ["dismissed", "Envoyé"], delivered: ["dismissed", "Remis"], read: ["resolved", "Lu"], clicked: ["resolved", "Cliqué"], failed: ["banned", "Échec"],
};
const STAGE: Record<string, string> = { requested: "open", accepted: "open", confirmed: "resolved", ongoing: "resolved", completed: "completed", cancelled: "cancelled", no_show: "cancelled" };
const more = "text-sm font-semibold text-brand-800 hover:underline";
const day = (d: string) => fmtDate(`${d}T12:00:00Z`);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <div className="space-y-1.5"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>{children}</div>;
}

function Bookings({ items, empty }: { items: FicheBooking[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {items.map((b) => (
        <li key={b.key} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-2">
          <span className="min-w-0 flex-1 basis-48">
            <span className="block truncate font-semibold text-ink">{b.title}</span>
            <span className="text-xs text-muted">{b.kind === "event" ? "Espace" : "Séjour"} · {b.ref} · {day(b.start)}{b.end !== b.start ? ` → ${day(b.end)}` : ""} · {formatXOF(b.amount)} (payé {formatXOF(b.paid)})</span>
          </span>
          <Pill s={STAGE[b.stage] ?? "open"} label={b.stageLabel} />
        </li>
      ))}
    </ul>
  );
}

function Reviews({ items, empty, written }: { items: FicheReview[]; empty: string; written?: boolean }) {
  if (!items.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {items.map((r) => (
        <li key={r.id} className="py-2">
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0"><strong>{r.rating} ★</strong> · {r.target}{written ? "" : ` · par ${r.author}`} <span className="text-xs text-muted">({fmtDate(r.createdAt)}{r.replied ? ", avec réponse" : ""})</span></span>
            <Pill s={r.status} />
          </div>
          {r.comment ? <p className="mt-0.5 break-words text-slate-600">{r.comment}</p> : null}
        </li>
      ))}
    </ul>
  );
}

/** Fiche 360° : réservations, avis, campagnes et messages reçus. Un bloc non autorisé par le rôle n'apparaît pas. */
export function UserActivityCards({ d, phone, canReviews, canCampaigns }: { d: UserActivity; phone: string; canReviews: boolean; canCampaigns: boolean }) {
  const { asClient, asHost, reviews, messages, inbox } = d;
  return (
    <>
      {asClient || asHost ? (
        <Card title={`Réservations (${(asClient?.total ?? 0) + (asHost?.total ?? 0)})`} action={<Link href={`/admin/reservations?q=${encodeURIComponent(phone)}`} className={more}>Tout voir</Link>}>
          <div className="space-y-4">
            {asClient ? <Group title={`Faites comme client (${asClient.total})`}><Bookings items={asClient.items} empty="Aucune réservation faite sur Moboo.ci." /></Group> : null}
            {asHost ? <Group title={`Reçues comme hôte (${asHost.total})`}><Bookings items={asHost.items} empty="Aucune réservation Moboo.ci reçue." /></Group> : null}
          </div>
        </Card>
      ) : null}

      {reviews ? (
        <Card title={`Avis (${reviews.receivedTotal + reviews.writtenTotal})`} action={canReviews ? <Link href="/admin/immobilier/avis" className={more}>Tout voir</Link> : null}>
          <div className="space-y-4">
            <Group title={`Reçus (${reviews.receivedTotal})${reviews.average ? ` · moyenne ${String(reviews.average).replace(".", ",")} ★ sur ${reviews.approved} avis validé(s)` : ""}`}><Reviews items={reviews.received} empty="Aucun avis reçu sur son profil, ses annonces, ses résidences ou ses espaces." /></Group>
            <Group title={`Écrits (${reviews.writtenTotal})`}><Reviews items={reviews.written} empty="Aucun avis écrit." written /></Group>
          </div>
        </Card>
      ) : null}

      {messages || inbox ? (
        <Card title="Campagnes et messages reçus" action={inbox?.conversation ? <Link href="/admin/centre-commercial/conversations" className={more}>Conversations</Link> : null}>
          <div className="space-y-3">
            {inbox ? (
              <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
                {inbox.conversation ? <>Conversation WhatsApp {inbox.conversation.status === "done" ? "terminée" : "en cours"} · dernier message le {fmtDateTime(inbox.conversation.lastMessageAt)}{inbox.conversation.unread ? <> · <strong>{inbox.conversation.unread} non lu(s)</strong></> : null}{inbox.conversation.assignedName ? ` · suivie par ${inbox.conversation.assignedName}` : ""}</> : "Aucune conversation WhatsApp avec l’équipe."}
              </p>
            ) : null}
            {messages?.optOut.length ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">Désinscrit des campagnes : {messages.optOut.map(channels).join(", ")}.</p> : null}
            {messages ? messages.items.length ? (
              <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
                {messages.items.map((m, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 py-2">
                    <span className="min-w-0">
                      {m.campaignId && canCampaigns ? <Link href={`/admin/centre-marketing/campagnes/${m.campaignId}`} className="block break-words font-semibold text-brand-800 hover:underline">{m.title}</Link> : <span className="block break-words font-semibold text-ink">{m.title}</span>}
                      <span className="text-xs text-muted">{KIND[m.kind]} · {channels(m.channel)} · {fmtDateTime(m.at)}</span>
                    </span>
                    <Pill s={STATUS[m.status][0]} label={STATUS[m.status][1]} />
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Aucun message envoyé à ce compte.</p> : null}
          </div>
        </Card>
      ) : null}

      {d.errors.length ? <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">Une partie de l’activité n’a pas pu être chargée : rechargez la page.</p> : null}
    </>
  );
}
