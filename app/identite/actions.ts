"use server";

import { API_URL } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";
import "@/lib/client-ip";

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

export interface KycOpen {
  firstName: string | null; defaultName: string; docTypes: string[]; requireDocNumber: boolean; challenge: string; app: string; deadline: string;
  /** Prestataire qui reçoit les photos pour le contrôle automatique (null : équipe Moboo seule). */
  provider?: string | null;
}

/** Page mobile ouverte par le QR code : le jeton suffit (aucune connexion sur le téléphone). */
export async function openKyc(token: string): Promise<{ ok: true; data: KycOpen } | { ok: false; error: string }> {
  const res = await fetch(`${API_URL}/identity/kyc/${encodeURIComponent(token)}`, {
    headers: { Accept: "application/json", ...relayHeaders(true) }, cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, error: "Connexion impossible. Réessayez dans un instant." };
  const data = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, data } : { ok: false, error: errMsg(data, "Lien de vérification invalide.") };
}

export async function submitKyc(token: string, payload: {
  docType: string; fullName: string; docNumber?: string; docExpiry?: string; front: string; back?: string; selfie: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`${API_URL}/identity/kyc/${encodeURIComponent(token)}`, {
    method: "POST", body: JSON.stringify(payload),
    headers: { Accept: "application/json", "Content-Type": "application/json", ...relayHeaders(true) }, cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, error: "Connexion impossible. Réessayez." };
  const data = await res.json().catch(() => ({}));
  return res.ok ? { ok: true } : { ok: false, error: errMsg(data, "Envoi impossible.") };
}
