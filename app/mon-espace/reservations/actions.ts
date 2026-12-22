"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

export type Stage = "requested" | "accepted" | "confirmed" | "ongoing" | "completed" | "cancelled" | "no_show";
/** Révélé une fois la réservation confirmée (acompte payé) : façon Airbnb. */
export interface BookingAccess {
  /** Espaces : page à partager aux invités (lieu, itinéraire). */
  inviteUrl?: string | null;
  code: string | null; codeLabel: string; address: string | null; latitude: number | null; longitude: number | null; mapsUrl: string | null;
  /** Guidage Waze (null sans coordonnées GPS ; absent des anciennes réponses). */
  wazeUrl?: string | null;
  hostPhone: string | null; hostName?: string | null; hostRole?: string | null; checkInTime: string | null; checkOutTime: string | null; instructions: string | null;
  wifiName: string | null; wifiPassword: string | null; houseRules: string | null;
}

export interface MyBooking {
  key: string; kind: "stay" | "event"; ref: string; title: string; place: string; photo: string | null; href: string | null;
  start: string; end: string; nights: number | null; guests: number; amount: number; deposit: number; paid: number;
  stage: Stage; stageLabel: string; payUrl: string | null;
  /** Séjour : acompte (solde sur place) ou totalité payée en ligne. */
  payMode?: "deposit" | "full"; expectedArrivalTime?: string | null;
  /** Demande acceptée : payer l'acompte avant cette date, sinon elle est annulée. */
  payBefore?: string | null;
  escrow: { status: string; amount: number; payoutStatus: string; refunded: number | null } | null;
  canCancel: boolean; canDispute: boolean; dispute: { id: string; number: string; status: string; statusLabel: string } | null;
  guest: { name: string; phone: string }; host: { name: string | null };
  cancellationReason: string | null; createdAt: string;
  access?: BookingAccess | null;
  /** Code d'arrivée jamais saisi : le client dit s'il est arrivé (à partir du jour d'arrivée). */
  arrival?: { canAnswer: boolean; answer: string | null } | null;
  /** Réservation payée : annulation avant le jour d'arrivée, remboursée ou non. */
  /** Espaces : barème 100 / 50 / 0 % (percent, amount, halfUntil). */
  cancelPolicy?: { refund: "full" | "partial" | "none"; freeUntil: string | null; percent?: number; amount?: number; halfUntil?: string; halfPercent?: number } | null;
  /** Paiement en cours : « Payer l’acompte » ou « Payer le solde » (espaces). */
  payLabel?: string | null;
  /** Espace : durée choisie (heure, journée, mois…), postes réservés, heures exactes. */
  creneau?: string | null; postes?: number | null; startAt?: string; endAt?: string;
  /** Espace : mode « reste au propriétaire » (DIRECT) ou « tout payé par Moboo » (MOBOO). */
  reste?: { mode: "DIRECT" | "MOBOO" | "MAIN"; amount: number; recuAt: string | null; payeAt: string | null; payeMontant: number | null; canDeclare: boolean } | null;
  /** Le propriétaire a signalé que le client n'est pas venu. */
  absence?: { le: string; contesteeAt: string | null } | null;
}
export interface MyBookingDetail extends MyBooking {
  windowDays: number; categories: { key: string; label: string }[]; outcomes: Record<string, string>;
}
export interface DisputeMessage { id: string; author: string; authorName: string; body: string; files: { name: string; url: string | null }[]; createdAt: string }
export interface MyDispute {
  id: string; number: string; kind: string; key: string; title: string; category: string; categoryLabel: string; description: string;
  desiredOutcome: string; desiredOutcomeLabel: string; amountClaimed: number | null; status: string; statusLabel: string; open: boolean;
  respondBy: string | null; resolution: string | null; resolutionLabel: string | null; refundAmount: number | null; refundRef: string | null;
  resolutionNote: string | null; closedAt: string | null; createdAt: string; updatedAt: string; messages?: DisputeMessage[];
}

export async function listMyBookings() {
  const { ok, data } = await authedFetch("/site/me/bookings", { method: "GET" });
  return ok ? (data as { items: MyBooking[]; disputesEnabled: boolean; windowDays: number }) : null;
}

export async function getMyBooking(key: string) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}`, { method: "GET" });
  return ok ? (data as MyBookingDetail) : null;
}

/** Reçu de paiement d'un espace réservé en ligne. */
export type MyReceipt = {
  reference: string; emisLe: string;
  client: { nom: string; telephone: string | null; email: string | null };
  salle: { nom: string; lieu: string };
  evenement: { type: string; nom: string | null; debut: string; fin: string; invites: number; creneau: string | null; postes?: number | null };
  statut: string; mode: "DIRECT" | "MOBOO"; prixTotal: number; encaisseParMoboo: number; rembourse: number; resteAPayerEnLigne: number;
  paiements: { numero: string; libelle: string; date: string; montant: number; frais: number; total: number; moyen: string; rembourse: number }[];
  reste: { montant: number; payeAt: string | null; payeMontant: number | null; recuAt: string | null; recuMontant: number | null } | null;
};
export async function getMyReceipt(key: string) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/recu`, { method: "GET" });
  return ok ? (data as MyReceipt) : null;
}

export async function getMyDispute(id: string) {
  const { ok, data } = await authedFetch(`/site/me/disputes/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? (data as MyDispute) : null;
}

const done = (ok: boolean, data: any, fallback: string) => {
  revalidatePath("/mon-espace/reservations", "layout");
  return ok ? { ok: true as const, data } : { ok: false as const, error: errMsg(data, fallback) };
};

export async function cancelBookingAction(key: string) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/cancel`, { method: "POST" });
  return done(ok, data, "Annulation impossible.");
}

export async function openDisputeAction(key: string, input: { category: string; description: string; desiredOutcome: string; amountClaimed?: number; files?: string[] }) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/dispute`, { method: "POST", body: JSON.stringify(input) });
  return done(ok, data, "Envoi impossible.");
}

export async function replyDisputeAction(id: string, input: { body: string; files?: string[] }) {
  const { ok, data } = await authedFetch(`/site/me/disputes/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify(input) });
  return done(ok, data, "Envoi impossible.");
}

export async function withdrawDisputeAction(id: string) {
  const { ok, data } = await authedFetch(`/site/me/disputes/${encodeURIComponent(id)}/withdraw`, { method: "POST" });
  return done(ok, data, "Action impossible.");
}

/** Espace en mode « reste au propriétaire » : le client confirme avoir payé le reste. */
export async function restePayeAction(key: string, montant: number) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/reste-paye`, { method: "POST", body: JSON.stringify({ montant }) });
  return done(ok, data, "Confirmation impossible.");
}

/** Absence signalée par le propriétaire : le client dit qu'il est bien venu. */
export async function jeSuisVenuAction(key: string) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/je-suis-venu`, { method: "POST" });
  return done(ok, data, "Envoi impossible.");
}

export type ArrivalAnswer = "arrived" | "absent" | "problem";

/** « Êtes-vous bien arrivé ? » : réponse depuis Mes réservations. */
export async function answerArrivalAction(key: string, answer: ArrivalAnswer, note?: string) {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/arrival`, { method: "POST", body: JSON.stringify({ answer, note }) });
  return done(ok, data, "Envoi impossible.");
}

/** Voyageur en route : distance au logement pour l'équipe Moboo (avec son accord). */
export async function sharePositionAction(key: string, lat: number, lng: number) {
  await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/position`, { method: "POST", body: JSON.stringify({ lat, lng }) }).catch(() => null);
  return { ok: true as const };
}

/** Séjour accepté, pas encore payé : payer l'acompte ou tout en ligne (si l'équipe l'a activé). */
export async function setPayModeAction(key: string, mode: "deposit" | "full") {
  const { ok, data } = await authedFetch(`/site/me/bookings/${encodeURIComponent(key)}/pay-mode`, { method: "POST", body: JSON.stringify({ mode }) });
  revalidatePath(`/mon-espace/reservations/${encodeURIComponent(key)}`);
  if (!ok) return { ok: false as const, error: (Array.isArray((data as any)?.message) ? (data as any).message[0] : (data as any)?.message) || "Changement impossible." };
  return { ok: true as const, paymentUrl: (data as any)?.paymentUrl as string | null, amount: Number((data as any)?.amount ?? 0) };
}
