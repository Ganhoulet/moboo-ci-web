import { notFound } from "next/navigation";
import { StayView } from "@/components/backoffice/stay-view";
import { getStayDetail } from "../stay-actions";
import { getReviewRequestStatus } from "../review-request-actions";
import { ReviewRequestButton } from "@/components/backoffice/review-request";

export const dynamic = "force-dynamic";

/** Back-office → Réservations → fiche d'un séjour Moboo.ci : étapes, argent, messages envoyés, journal et actions. */
export default async function StayBookingPage({ params }: { params: { id: string } }) {
  const s = await getStayDetail(params.id);
  if (!s) notFound();
  // Demande d'avis : après le départ, pour un séjour payé et non annulé.
  const key = `stay:${s.id}`;
  const ended = ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"].includes(s.status) && s.checkOut.slice(0, 10) <= new Date().toISOString().slice(0, 10);
  const status = ended ? (await getReviewRequestStatus([key]))[key] ?? null : null;
  return <StayView s={s} review={ended ? <ReviewRequestButton bookingKey={key} initial={status} /> : null} />;
}
