"use server";

import { authedFetch } from "@/lib/server-api";
import { getSession } from "@/lib/session";
import "@/lib/client-ip";
import { guestPhoneOk, GUEST_PHONE_ERROR } from "@/lib/guest-phone";

export type ReserveState = {
  ok: boolean;
  message: string;
  bookingId?: string;
  /** Compte obligatoire pour réserver (réglage du back-office) : proposer la connexion. */
  loginRequired?: boolean;
  /** Réservé sans être connecté : nom et numéro, pour proposer de créer le compte. */
  account?: { name: string; phone: string } | null;
} | null;

/** Envoie la demande de réservation au moteur (server-side → pas de souci CORS). */
const LOGIN_MESSAGE = "Connectez-vous pour réserver : vous suivez la réponse de l'hôte et payez l'acompte depuis « Mes réservations ».";
const errMessage = (d: any, fb: string): string => (typeof d?.error?.message === "string" ? d.error.message : typeof d?.message === "string" ? d.message : fb);

export async function submitReservation(
  _prev: ReserveState,
  formData: FormData,
): Promise<ReserveState> {
  const payload = {
    apartmentId: String(formData.get("apartmentId") || ""),
    // Formule de l'hôte (journée, demi-journée…) : prix et horaires vérifiés par le moteur.
    tariffId: String(formData.get("tariffId") || "").slice(0, 60) || undefined,
    guestName: String(formData.get("guestName") || "").trim(),
    guestPhone: String(formData.get("guestPhone") || "").trim(),
    checkIn: String(formData.get("checkIn") || ""),
    checkOut: String(formData.get("checkOut") || "") || undefined,
    personsCount: Number(formData.get("personsCount") || 1),
    guestEmail: String(formData.get("guestEmail") || "").trim().slice(0, 160) || undefined,
    // Réserver pour un proche (facultatif) : vérifié par le moteur.
    beneficiaryName: String(formData.get("beneficiaryName") || "").trim().slice(0, 80) || undefined,
    beneficiaryPhone: String(formData.get("beneficiaryPhone") || "").trim().slice(0, 30) || undefined,
    // Heure d'arrivée prévue (facultative) : montrée à l'hôte et au gardien.
    expectedArrivalTime: String(formData.get("expectedArrivalTime") || "").trim().slice(0, 5) || undefined,
  };
  const forSomeone = payload.beneficiaryName ? ` Dès l'acompte payé, ${payload.beneficiaryName} recevra son code d'arrivée, l'adresse et l'itinéraire sur son téléphone.` : "";

  if (!payload.apartmentId || !payload.guestName || !payload.guestPhone || !payload.checkIn) {
    return { ok: false, message: "Merci de remplir le logement, vos nom et téléphone, et la date d'arrivée." };
  }
  // Connecté : le moteur prend le numéro du compte.
  if (!getSession() && !guestPhoneOk(payload.guestPhone)) return { ok: false, message: GUEST_PHONE_ERROR };

  try {
    const { ok, status, data } = await authedFetch("/marketplace/reserve", { method: "POST", body: JSON.stringify(payload) });
    if (status === 401) return { ok: false, loginRequired: true, message: errMessage(data, LOGIN_MESSAGE) };
    if (!ok) {
      return { ok: false, message: errMessage(data, "La demande a échoué. Réessayez.") };
    }
    return {
      ok: true,
      account: getSession() ? null : { name: payload.guestName, phone: payload.guestPhone },
      bookingId: data.bookingId,
      message:
        (getSession()
          ? "Demande envoyée ! L'hôte va confirmer la disponibilité : vous serez prévenu dans Mon espace, puis vous payez l'acompte depuis Mon espace → Mes réservations."
          : "Demande envoyée ! L'hôte va confirmer la disponibilité — vous recevrez alors sur ce numéro, par WhatsApp ou SMS, le lien pour payer l'acompte.") + forSomeone,
    };
  } catch {
    return { ok: false, message: "Service indisponible pour le moment. Réessayez plus tard." };
  }
}

/** Demande de réservation d'un espace événementiel. */
export async function submitEventReservation(
  _prev: ReserveState,
  formData: FormData,
): Promise<ReserveState> {
  const espaceId = String(formData.get("espaceId") || "");
  const payload = {
    guestName: String(formData.get("guestName") || "").trim(),
    guestPhone: String(formData.get("guestPhone") || "").trim(),
    dateDebut: String(formData.get("dateDebut") || ""),
    dateFin: String(formData.get("dateFin") || ""),
    nbInvites: Number(formData.get("nbInvites") || 1),
    typeEvenement: String(formData.get("typeEvenement") || "") || undefined,
    nomEvenement: String(formData.get("nomEvenement") || "") || undefined,
    guestEmail: String(formData.get("guestEmail") || "").trim().slice(0, 160) || undefined,
    // Lot 2 : créneau choisi (matinée, après-midi, soirée, journée) et nombre de jours.
    creneau: String(formData.get("creneau") || "") || undefined,
    nbJours: Number(formData.get("nbJours") || 1) || 1,
    // Lieu de travail : à l'heure (début et durée) ou au mois.
    heureDebut: String(formData.get("heureDebut") || "").slice(0, 5) || undefined,
    nbHeures: Number(formData.get("nbHeures")) || undefined,
    nbMois: Number(formData.get("nbMois")) || undefined,
    // Lot 3 : options payantes cochées (traiteur, décoration…).
    options: formData.getAll("options").map(String).filter(Boolean).slice(0, 20),
    // Mode « reste au propriétaire » : le client peut préférer tout payer par Moboo.
    paiement: formData.get("paiement") === "moboo" ? "moboo" : undefined,
  };
  if (payload.creneau === "heure" && !payload.heureDebut) return { ok: false, message: "Choisissez l’heure de début." };
  if (formData.has("creneau") && !payload.creneau) return { ok: false, message: "Choisissez un créneau." };
  if (!espaceId || !payload.guestName || !payload.guestPhone || !payload.dateDebut || !payload.dateFin) {
    return { ok: false, message: "Merci de remplir les dates, vos nom et téléphone." };
  }
  // Connecté : le moteur prend le numéro du compte.
  if (!getSession() && !guestPhoneOk(payload.guestPhone)) return { ok: false, message: GUEST_PHONE_ERROR };
  try {
    const { ok, status, data } = await authedFetch(`/marketplace/espaces/${encodeURIComponent(espaceId)}/reserve`, { method: "POST", body: JSON.stringify(payload) });
    if (status === 401) return { ok: false, loginRequired: true, message: errMessage(data, LOGIN_MESSAGE) };
    if (!ok) {
      return { ok: false, message: errMessage(data, "La demande a échoué. Réessayez.") };
    }
    return {
      ok: true,
      account: getSession() ? null : { name: payload.guestName, phone: payload.guestPhone },
      message:
        payload.creneau
          ? `Demande envoyée ! Le propriétaire confirme la date et le prix ; vous recevez ensuite le lien pour payer ${payload.creneau === "heure" || formData.has("postes") ? "en ligne" : "l’acompte"}.`
          : "Demande envoyée ! Le propriétaire va vous recontacter pour confirmer la date et le devis.",
    };
  } catch {
    return { ok: false, message: "Service indisponible pour le moment. Réessayez plus tard." };
  }
}

/** Nom et téléphone du compte connecté, pour pré-remplir les formulaires de réservation (fiches en cache). */
export async function myBookingContact(): Promise<{ name: string; phone: string } | null> {
  const { getSession, displayName } = await import("@/lib/session");
  const a = getSession();
  if (!a) return null;
  const name = displayName(a);
  return { name: name === a.phone ? "" : name, phone: a.phone ?? "" };
}

export type VisitState = { ok: true; token: string } | { ok: false; message: string } | null;

/** Demande de visite gratuite d'une salle (lot 3) : le propriétaire confirme dans Moboo Event. */
export async function requestVisit(_prev: VisitState, formData: FormData): Promise<VisitState> {
  const espaceId = String(formData.get("espaceId") || "");
  const body = {
    nom: String(formData.get("nom") || "").trim(),
    telephone: String(formData.get("telephone") || "").trim(),
    email: String(formData.get("email") || "").trim().slice(0, 160) || undefined,
    debut: String(formData.get("debut") || ""),
  };
  if (!espaceId || !body.nom || !body.telephone || !body.debut) return { ok: false, message: "Choisissez un créneau et indiquez votre nom et votre téléphone." };
  if (!guestPhoneOk(body.telephone)) return { ok: false, message: GUEST_PHONE_ERROR };
  try {
    const { ok, data } = await authedFetch(`/marketplace/espaces/${encodeURIComponent(espaceId)}/visites`, { method: "POST", body: JSON.stringify(body) });
    if (!ok) return { ok: false, message: errMessage(data, "La demande de visite a échoué. Réessayez.") };
    return { ok: true, token: String((data as any)?.token ?? "") };
  } catch {
    return { ok: false, message: "Service indisponible pour le moment. Réessayez plus tard." };
  }
}
