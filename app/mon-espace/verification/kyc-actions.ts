"use server";

import QRCode from "qrcode";
import { authedFetch } from "@/lib/server-api";

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

export interface KycSession { id: string; url: string; qr: string; expiresAt: string; minutes: number }
export interface KycStatus {
  id: string; status: "created" | "opened" | "submitted" | "expired" | "cancelled"; expiresAt: string;
  result: { status: string; adminNote: string | null } | null;
}

/** « Vérifier mon identité » : session unique + QR code vers la page mobile. */
export async function createKycSessionAction(): Promise<{ ok: true; session: KycSession } | { ok: false; error: string }> {
  const { ok, data } = await authedFetch("/site/me/verification/session", { method: "POST", body: JSON.stringify({ app: "site" }) });
  if (!ok) return { ok: false, error: errMsg(data, "Impossible de démarrer la vérification.") };
  const qr = await QRCode.toDataURL(data.url, { margin: 1, width: 260, color: { dark: "#000000", light: "#ffffff" } });
  return { ok: true, session: { id: data.id, url: data.url, qr, expiresAt: data.expiresAt, minutes: data.minutes } };
}

export async function kycSessionStatusAction(id: string): Promise<KycStatus | null> {
  const { ok, data } = await authedFetch(`/site/me/verification/session/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? (data as KycStatus) : null;
}
