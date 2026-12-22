"use server";

import { submitInquiry } from "@/lib/api";
import { getAccessToken, getSession } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings";

export type InquiryState = { ok: boolean; message: string; link?: { href: string; label: string }; account?: { name: string; phone: string } | null } | null;

/**
 * Envoie la demande (avec le compte connecté s'il y en a un) et, si l'annonceur
 * a un compte sur le site, indique où suivre la réponse dans « Messages ».
 */
async function send(input: Parameters<typeof submitInquiry>[0], okMessage: string): Promise<InquiryState> {
  const loggedIn = !!getSession();
  const { ok, data } = await submitInquiry(input, loggedIn ? getAccessToken() : null);
  if (!ok) return { ok: false, message: (data && data.message) || "Envoi impossible. Réessayez." };
  if (!data?.conversationId) return { ok: true, message: okMessage };
  return loggedIn
    ? { ok: true, message: `${okMessage} Sa réponse arrivera dans vos messages.`, link: { href: `/mon-espace/messages/${data.conversationId}`, label: "Voir la conversation" } }
    : { ok: true, message: `${okMessage} Pour lire sa réponse sur Moboo.ci, connectez-vous avec ce numéro.`, link: { href: "/compte", label: "Se connecter / créer un compte" } };
}

export async function sendInquiryAction(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const listingId = String(formData.get("listingId") || "") || undefined;
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const message = String(formData.get("message") || "").trim() || undefined;
  const email = String(formData.get("email") || "").trim() || undefined;
  const userType = String(formData.get("userType") || "") || undefined;
  const ref = String(formData.get("ref") || "") || undefined;

  if (!name || phone.replace(/[^0-9]/g, "").length < 8) {
    return { ok: false, message: "Entrez votre nom et un numéro de téléphone valide." };
  }
  try {
    const { notifications } = await getSiteSettings();
    return await send({ listingId, name, phone, email, message, userType, ref }, notifications.inquirySuccessText);
  } catch {
    return { ok: false, message: "Service indisponible. Réessayez plus tard." };
  }
}

/** Demande de réservation (meublé/événementiel) avec plage de dates. */
export async function requestReservationAction(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const listingId = String(formData.get("listingId") || "") || undefined;
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const checkIn = String(formData.get("checkIn") || "").trim();
  const checkOut = String(formData.get("checkOut") || "").trim();
  const guests = String(formData.get("guests") || "").trim();

  if (!name || phone.replace(/[^0-9]/g, "").length < 8) {
    return { ok: false, message: "Entrez votre nom et un numéro de téléphone valide." };
  }
  if (!checkIn || !checkOut) {
    return { ok: false, message: "Choisissez vos dates sur le calendrier." };
  }
  const motif = String(formData.get("motif") || "").trim().slice(0, 40);
  const parts = [checkIn === checkOut ? `Réservation le ${checkIn}` : `Réservation du ${checkIn} au ${checkOut}`];
  if (motif) parts.push(motif);
  if (guests) parts.push(`${guests} personne(s)`);
  try {
    const { notifications } = await getSiteSettings();
    const r = await send(
      { listingId, name, phone, kind: "reservation", preferredDate: checkIn, message: parts.join(" · ") },
      notifications.reservationSuccessText,
    );
    // Sans compte : proposé avec le nom et le numéro donnés, un code suffit.
    return r?.ok && !getSession() ? { ...r, message: notifications.reservationSuccessText, account: { name, phone } } : r;
  } catch {
    return { ok: false, message: "Service indisponible. Réessayez plus tard." };
  }
}

/** Demande de visite (avec date souhaitée). */
export async function requestVisitAction(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const listingId = String(formData.get("listingId") || "") || undefined;
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const preferredDate = String(formData.get("preferredDate") || "").trim() || undefined;
  const champ = (k: string, n = 60) => String(formData.get(k) || "").trim().slice(0, n);
  const reponse = champ("reponse");
  const details = [champ("moment") && `Moment : ${champ("moment").toLowerCase()}`, reponse && `${champ("question", 40)} : ${reponse.toLowerCase()}`].filter(Boolean);

  if (!name || phone.replace(/[^0-9]/g, "").length < 8) {
    return { ok: false, message: "Entrez votre nom et un numéro de téléphone valide." };
  }
  try {
    const { notifications } = await getSiteSettings();
    return await send(
      { listingId, name, phone, kind: "visit", preferredDate, message: [preferredDate ? `Demande de visite pour le ${preferredDate}` : "Demande de visite", ...details].join(" · ") },
      notifications.visitSuccessText,
    );
  } catch {
    return { ok: false, message: "Service indisponible. Réessayez plus tard." };
  }
}
