"use server";

import { siteRequestOtp, siteVerifyOtp } from "@/lib/api";
import { GUEST_PHONE_ERROR, guestPhoneOk } from "@/lib/guest-phone";
import { nomComplet } from "@/lib/nom-complet";
import { setSession } from "@/lib/session";
import { safeNext, startTwoFactor } from "@/lib/two-factor";
import { flashTrack } from "@/lib/track-flash";

const errMsg = (d: any, fb: string): string => {
  const m = d?.error?.message ?? d?.message;
  return (Array.isArray(m) ? m[0] : typeof m === "string" ? m : "") || fb;
};

export type CodeSent = { ok: true; channel: string; devCode?: string } | { ok: false; error: string; needEmail?: boolean };

/** Réservation : code envoyé au numéro saisi, pour créer le compte (ou se connecter) sans quitter la page. */
export async function sendBookingCode(input: { phone: string; email?: string }): Promise<CodeSent> {
  const phone = String(input.phone || "").trim();
  if (!guestPhoneOk(phone)) return { ok: false, error: GUEST_PHONE_ERROR };
  const email = String(input.email || "").trim().slice(0, 160) || undefined;
  const { ok, data } = await siteRequestOtp(phone, undefined, "auto", { email });
  if (!ok) return { ok: false, error: errMsg(data, "Le code n’a pas pu être envoyé. Réessayez.") };
  // Ni WhatsApp ni SMS pour ce numéro : code par e-mail.
  if (data?.channel === "none" && !data?.devCode) {
    return { ok: false, needEmail: true, error: email ? "Envoi impossible à cette adresse : vérifiez-la et réessayez." : "Le code n’a pas pu partir sur ce numéro. Indiquez une adresse e-mail pour le recevoir." };
  }
  return { ok: true, channel: data?.channel ?? "none", devCode: data?.devCode };
}

/** Code juste : compte créé (particulier, avec le nom donné) ou retrouvé par son numéro, et connecté. */
export async function confirmBookingCode(input: { phone: string; name: string; code: string; next: string }): Promise<{ ok: true; redirectTo?: string } | { ok: false; error: string }> {
  const { ok, data } = await siteVerifyOtp({ phone: String(input.phone || "").trim(), code: String(input.code || "").trim(), ...nomComplet(input.name), accountType: "particulier" });
  // Compte protégé par un second code : on y passe, puis retour sur la fiche.
  if (ok && (data as any)?.twoFactor) return { ok: true, redirectTo: startTwoFactor(data, safeNext(input.next)) };
  if (!ok || !data?.accessToken || !data?.account) return { ok: false, error: errMsg(data, "Code incorrect ou expiré.") };
  setSession(data, data.account);
  if ((data as any)?.isNew) flashTrack("signup");
  return { ok: true };
}
