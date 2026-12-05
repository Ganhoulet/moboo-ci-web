import { notFound } from "next/navigation";
import { StayView } from "@/components/backoffice/stay-view";
import { getStayDetail } from "../stay-actions";

export const dynamic = "force-dynamic";

/** Back-office → Réservations → fiche d'un séjour Moboo.ci : étapes, argent, messages envoyés, journal et actions. */
export default async function StayBookingPage({ params }: { params: { id: string } }) {
  const s = await getStayDetail(params.id);
  if (!s) notFound();
  return <StayView s={s} />;
}
