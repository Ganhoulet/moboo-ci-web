import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard-ui";
import { DisputePill, StagePill, StageSteps, fcfa, frDay } from "@/components/booking-ui";
import { CancelBookingButton, DisputeForm } from "@/components/booking-dispute";
import { getSiteSettings } from "@/lib/settings";
import { answerArrivalAction, getMyBooking, sharePositionAction } from "../actions";
import { ArrivalAnswer } from "@/components/arrival-answer";
import { cancellationPolicy } from "@/lib/booking-policy";
import { ArrivalGuide } from "@/components/arrival-guide";
import { RestePanel } from "@/components/reste-panel";
import { DUREE_LABEL, toutEnLigne } from "@/lib/espace-durees";
import { AbsencePanel } from "@/components/absence-panel";
import { PayModeChoice } from "@/components/pay-mode-choice";

export const dynamic = "force-dynamic";

const ESCROW: Record<string, string> = {
  PENDING: "Lien de paiement envoyé, en attente de paiement",
  HELD: "Payé : conservé par Moboo jusqu’à votre arrivée",
  RELEASED: "Versé à l’hôte",
  PARTIALLY_RELEASED: "Versé à l’hôte (une partie retenue)",
  REFUNDED: "Remboursé",
  FAILED: "Paiement échoué",
  EXPIRED: "Lien expiré : acompte non payé à temps",
  LATE_PAID: "Payé après l’annulation : remboursement en cours",
  REFUND_DUE: "Remboursement en cours par l’équipe Moboo",
  REFUND_SENDING: "Remboursement envoyé sur votre mobile money, en cours",
};

/** Mon espace → Réservation : étapes, montants, acompte, annulation, litige. */
export default async function BookingDetail({ params }: { params: { key: string } }) {
  const key = decodeURIComponent(params.key);
  const [b, settings] = await Promise.all([getMyBooking(key), getSiteSettings()]);
  if (!b) notFound();
  const policy = cancellationPolicy(settings.disputes);
  // Espace réservé à l'heure ou au poste : tout est payé en ligne, à une heure précise.
  const tout = b.kind === "event" && toutEnLigne(b.creneau, b.postes);
  // Petite réservation payée au propriétaire à l'arrivée.
  const arrivee = b.reste?.mode === "MAIN";
  const heure = (iso?: string) => new Date(iso ?? "").toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const limite = (iso?: string | null) => new Date(iso ?? "").toLocaleString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC", ...(tout ? { hour: "2-digit", minute: "2-digit" } as const : {}) });
  const disputeOpen = b.dispute && ["open", "awaiting_host", "awaiting_guest", "review"].includes(b.dispute.status);

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/mon-espace/reservations" className="text-sm font-semibold text-brand-800 hover:underline">← Mes réservations</Link>
      <PageHeader title={b.title} sub={`${b.place} · réservation ${b.ref}`} />

      <section className="space-y-4 rounded-2xl bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <StagePill stage={b.stage} label={b.stageLabel} />
          {b.dispute ? <Link href={`/mon-espace/reservations/litige/${b.dispute.id}`}><DisputePill status={b.dispute.status} label={`${b.dispute.number} · ${b.dispute.statusLabel}`} /></Link> : null}
        </div>
        <StageSteps stage={b.stage} kind={b.kind} arrivee={arrivee} />
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">{b.end === b.start ? "Date" : b.kind === "stay" ? "Arrivée" : "Début"}</dt><dd className="font-semibold text-ink">{frDay(b.start)}</dd></div>
          {b.end !== b.start ? <div><dt className="text-muted">{b.kind === "stay" ? "Départ" : "Fin"}</dt><dd className="font-semibold text-ink">{frDay(b.end)}</dd></div> : null}
          {b.kind === "event" && b.creneau ? <div><dt className="text-muted">Durée</dt><dd className="font-semibold text-ink">{DUREE_LABEL[b.creneau] ?? b.creneau}{b.creneau === "heure" ? ` · de ${heure(b.startAt)} à ${heure(b.endAt)}` : ""}</dd></div> : null}
          {b.postes ? <div><dt className="text-muted">Postes</dt><dd className="font-semibold text-ink">{b.postes}</dd></div> : null}
          <div><dt className="text-muted">{b.kind === "stay" ? "Voyageurs" : tout || b.creneau === "mois" ? "Personnes" : "Invités"}</dt><dd className="font-semibold text-ink">{b.guests}{b.nights ? ` · ${b.nights} nuit${b.nights > 1 ? "s" : ""}` : ""}</dd></div>
          {b.amount ? <div><dt className="text-muted">Montant total</dt><dd className="font-semibold text-ink">{fcfa(b.amount)}</dd></div> : <div><dt className="text-muted">Montant</dt><dd className="text-ink">Devis envoyé par le propriétaire</dd></div>}
          {b.expectedArrivalTime ? <div><dt className="text-muted">Arrivée prévue</dt><dd className="font-semibold text-ink">vers {b.expectedArrivalTime}</dd></div> : null}
          {b.deposit ? <div><dt className="text-muted">{b.payMode === "full" ? "Payé en ligne (totalité)" : tout ? "À payer en ligne (totalité)" : "Acompte"}</dt><dd className="font-semibold text-ink">{fcfa(b.deposit)}</dd></div> : null}
          {b.escrow ? <div><dt className="text-muted">{tout ? "Paiement en ligne" : "Acompte en ligne"}</dt><dd className="font-semibold text-ink">{ESCROW[b.escrow.status] ?? b.escrow.status}{b.escrow.refunded ? ` (${fcfa(b.escrow.refunded)} remboursés)` : ""}</dd></div> : null}
          {b.host.name ? <div><dt className="text-muted">Hôte</dt><dd className="font-semibold text-ink">{b.host.name}</dd></div> : null}
          {b.cancellationReason ? <div className="sm:col-span-2"><dt className="text-muted">Motif d’annulation</dt><dd className="text-ink">{b.cancellationReason}</dd></div> : null}
        </dl>
        {arrivee && b.stage === "confirmed" ? <p className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-900">Vous payez {fcfa(b.amount)} au propriétaire à votre arrivée, pas plus. Ne payez rien avant d’être sur place.</p> : null}
        {b.payBefore ? <p className="rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">{b.payLabel === "Payer le solde"
          ? `Payez le solde avant le ${new Date(b.payBefore).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Abidjan" })} : tout sera réglé avant l’événement.`
          : `Payez ${tout ? "votre réservation" : "l’acompte"} avant le ${new Date(b.payBefore).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" })} : passé ce délai, la demande est annulée et les dates sont libérées.`}</p> : null}
        {b.kind === "stay" && b.payUrl && settings.disputes.payFullOnline ? (
          <PayModeChoice bookingKey={b.key} mode={b.payMode ?? "deposit"} total={b.amount} label={settings.disputes.payFullOnlineLabel}
            depositDefault={b.payMode === "full" ? null : b.deposit} />
        ) : null}
        <div className="flex flex-wrap gap-2">
          {b.payUrl ? <a href={b.payUrl} className="btn-primary bg-brand-800 hover:bg-brand-900" rel="noopener noreferrer">{b.payLabel === "Payer le solde" ? `Payer le solde (${fcfa(Math.max(0, b.amount - b.paid))})` : b.payMode === "full" || tout ? `Payer la totalité (${fcfa(b.deposit)})` : `Payer l’acompte (${fcfa(b.deposit)})`}</a> : null}
          {b.href ? <Link href={b.href} className="rounded-full px-4 py-2 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">Voir l’annonce</Link> : null}
          {b.kind === "event" && b.paid > 0 && !arrivee ? <Link href={`/mon-espace/reservations/${encodeURIComponent(b.key)}/recu`} className="rounded-full px-4 py-2 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">Reçu de paiement</Link> : null}
          {b.canCancel ? <CancelBookingButton bookingKey={b.key} confirmee={arrivee && b.stage === "confirmed"} refund={b.cancelPolicy?.refund} amount={b.cancelPolicy?.amount} /> : null}
        </div>
        {(b.payUrl || b.stage === "requested") && b.kind === "stay" ? <p className="text-xs text-muted"><strong>Annulation :</strong> {policy.cancel} {policy.noShow}</p> : null}
        {b.cancelPolicy ? (
          <p className="text-xs text-muted">
            {b.cancelPolicy.percent != null && b.cancelPolicy.halfUntil
              ? `Annulation : remboursé à 100 % jusqu’au ${limite(b.cancelPolicy.freeUntil)}${b.cancelPolicy.halfPercent === 0 ? "" : `, à ${b.cancelPolicy.halfPercent ?? 50} % jusqu’au ${limite(b.cancelPolicy.halfUntil)}`}, plus rien ensuite. Si vous annulez aujourd’hui : ${b.cancelPolicy.percent} % remboursé${b.cancelPolicy.amount ? ` (${fcfa(b.cancelPolicy.amount)})` : ""}.`
              : b.cancelPolicy.refund === "full" && b.cancelPolicy.freeUntil
                ? `Annulation gratuite jusqu’au ${new Date(b.cancelPolicy.freeUntil).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" })} : l’acompte vous est remboursé.`
                : "Le délai d’annulation gratuite est passé : en cas d’annulation, l’acompte n’est pas remboursé."}
          </p>
        ) : null}
        {b.stage === "requested" ? <p className="text-xs text-muted">{tout
          ? "Le propriétaire confirme la disponibilité et le prix ; vous recevez ensuite le lien pour payer la totalité en ligne. L’argent est conservé par Moboo et versé au propriétaire après votre venue."
          : b.kind === "event"
          ? "Le propriétaire confirme la disponibilité et le prix ; vous recevez ensuite le lien de paiement de l’acompte. Le solde se paie en ligne quelques jours avant l’événement. L’argent est conservé par Moboo et versé au propriétaire après l’événement."
          : "L’hôte confirme la disponibilité ; vous recevez ensuite le lien de paiement de l’acompte par WhatsApp ou SMS. L’acompte est conservé par Moboo et versé à l’hôte après votre arrivée."}</p> : null}
      </section>

      {b.absence ? <AbsencePanel bookingKey={b.key} conteste={!!b.absence.contesteeAt} /> : null}

      {b.arrival?.canAnswer ? <ArrivalAnswer send={answerArrivalAction.bind(null, b.key)} noShow={policy.noShow} /> : null}

      {b.access ? (
        <section className="space-y-3 rounded-2xl border border-green-200 bg-green-50 p-5">
          <h2 className="font-display text-lg font-bold text-ink">{b.kind === "event" ? "Le jour J" : "Votre arrivée"}</h2>
          {b.access.inviteUrl ? (
            <p className="rounded-lg bg-white p-3 text-sm ring-1 ring-green-200">
              <strong className="text-ink">Pour vos invités :</strong> une page avec le lieu et l’itinéraire, à partager sur WhatsApp.{" "}
              <a href={b.access.inviteUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-green-800 underline">Ouvrir la page invités</a>
            </p>
          ) : null}
          {b.access.code ? (
            <div>
              <p className="text-sm font-semibold text-green-800">{b.access.codeLabel}</p>
              <p className="font-mono text-3xl font-extrabold tracking-[0.3em] text-ink">{b.access.code}</p>
              <p className="text-xs text-slate-600">
                {b.kind === "stay"
                  ? "Donnez ce code à l’hôte à votre arrivée : il le saisit dans Moboo Resi pour valider votre entrée et débloquer le versement de l’acompte."
                  : arrivee
                    ? "Donnez ce code au propriétaire en arrivant, au moment de le payer. Ne l’envoyez pas avant."
                  : b.access.codeLabel.startsWith("Code du jour J")
                    ? "Donnez ce code au propriétaire à votre arrivée le jour de l’événement, pas avant : il le saisit dans Moboo Event et sa part ne lui est versée qu’après l’événement."
                    : "Présentez cette référence au propriétaire le jour de l’événement : elle prouve que vous venez de Moboo."}
              </p>
            </div>
          ) : null}
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {b.access.hostPhone && b.kind === "stay" ? <div className="sm:col-span-2"><dt className="text-muted">Votre hôte</dt><dd className="font-semibold text-ink">{b.access.hostName ? `${b.access.hostName}${b.access.hostRole ? ` (${b.access.hostRole})` : ""} · ` : ""}{b.access.hostPhone}</dd></div> : null}
            {b.access.address ? <div className="sm:col-span-2"><dt className="text-muted">Adresse exacte</dt><dd className="font-semibold text-ink">{b.access.address}</dd></div> : null}
            {b.access.checkInTime ? <div><dt className="text-muted">{b.kind === "stay" ? "Arrivée à partir de" : "Ouverture"}</dt><dd className="font-semibold text-ink">{b.access.checkInTime}</dd></div> : null}
            {b.access.checkOutTime ? <div><dt className="text-muted">{b.kind === "stay" ? "Départ avant" : "Fermeture"}</dt><dd className="font-semibold text-ink">{b.access.checkOutTime}</dd></div> : null}
            {b.access.instructions ? <div className="sm:col-span-2"><dt className="text-muted">Accès</dt><dd className="whitespace-pre-line text-ink">{b.access.instructions}</dd></div> : null}
            {b.access.wifiName ? <div><dt className="text-muted">Wi‑Fi</dt><dd className="font-semibold text-ink">{b.access.wifiName}{b.access.wifiPassword ? ` · ${b.access.wifiPassword}` : ""}</dd></div> : null}
            {b.access.houseRules ? <div className="sm:col-span-2"><dt className="text-muted">Règlement</dt><dd className="whitespace-pre-line text-ink">{b.access.houseRules}</dd></div> : null}
          </dl>
          {b.access.latitude != null && b.access.longitude != null ? (
            <ArrivalGuide settings={settings.maps} lat={b.access.latitude} lng={b.access.longitude} title={b.title}
              mapsUrl={b.access.mapsUrl} wazeUrl={b.access.wazeUrl ?? null}
              place={b.kind === "event" ? "de la salle" : undefined}
              share={b.stage === "confirmed" && b.kind === "stay" ? sharePositionAction.bind(null, b.key) : undefined} />
          ) : null}
          <div className="flex flex-wrap gap-2">
            {b.access.mapsUrl && (b.access.latitude == null || b.access.longitude == null) ? <a href={b.access.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary bg-green-700 hover:bg-green-800">Itinéraire (GPS)</a> : null}
            {b.access.hostPhone ? <a href={`tel:${b.access.hostPhone}`} className="rounded-full px-4 py-2 text-sm font-semibold text-green-800 ring-1 ring-green-300 hover:bg-green-100">{b.kind === "stay" ? "Appeler l’hôte" : "Appeler le propriétaire"}</a> : null}
          </div>
        </section>
      ) : null}

      {b.kind === "event" && b.reste?.mode === "DIRECT" && (b.stage === "confirmed" || b.stage === "ongoing" || b.stage === "completed") ? <RestePanel bookingKey={b.key} reste={b.reste} /> : null}

      {disputeOpen ? (
        <p className="rounded-2xl bg-violet-50 p-4 text-sm text-violet-900">Un litige est en cours pour cette réservation. <Link href={`/mon-espace/reservations/litige/${b.dispute!.id}`} className="font-semibold underline">Suivre le litige</Link></p>
      ) : b.canDispute ? (
        <DisputeForm bookingKey={b.key} categories={b.categories} outcomes={b.outcomes} intro={settings.disputes.intro}
          {...(b.kind === "event" && b.reste?.mode === "DIRECT" && !b.reste.payeAt && !b.reste.recuAt
            ? { preset: { category: "not_as_described", outcome: "refund_full" }, buttonLabel: "Salle non conforme à l’annonce / autre problème" }
            : {})} />
      ) : null}
    </div>
  );
}
