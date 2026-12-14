"use server";

import { API_URL } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";
import "@/lib/client-ip";
import { checkEarlyAccess, earlyAccessWhatsappUrl, type StorePlatform } from "@/lib/app-stores";

export type EarlyAccessResult = { ok: true; whatsappUrl: string } | { ok: false; error: string };

const errMessage = (d: any, fb: string): string => {
  const m = d?.error?.message ?? d?.message;
  return Array.isArray(m) ? String(m[0] ?? fb) : typeof m === "string" ? m : fb;
};

/**
 * Accès anticipé à l'app Moboo.ci : enregistre la demande dans le back-office
 * (module beta-access de l'API, app = mobooci) puis renvoie le lien WhatsApp
 * pré-rédigé vers l'équipe, comme pour Moboo Resi et Moboo Event.
 * Le relais transmet l'adresse du visiteur : la limite 5/min s'applique par visiteur.
 */
export async function requestEarlyAccess(input: { name: string; phone: string; email: string; platform: StorePlatform; source?: string; website?: string; campaign?: string }): Promise<EarlyAccessResult> {
  const d = {
    name: String(input?.name ?? "").trim().slice(0, 120),
    phone: String(input?.phone ?? "").trim().slice(0, 40),
    email: String(input?.email ?? "").trim().toLowerCase().slice(0, 160),
    platform: (input?.platform === "ios" ? "ios" : "android") as StorePlatform,
  };
  const bad = checkEarlyAccess(d);
  if (bad) return { ok: false, error: bad };
  const source = String(input?.source ?? "site").replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "site";
  // Campagne d'origine (utm) : rangée dans le champ « message » de la demande, montrée au back-office.
  const campaign = String(input?.campaign ?? "").replace(/[<>{}\r\n]/g, "").slice(0, 300);
  try {
    const res = await fetch(`${API_URL}/beta-access?app=mobooci`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...relayHeaders(true) },
      body: JSON.stringify({ ...d, source, ...(campaign ? { message: campaign } : {}), website: String(input?.website ?? "").slice(0, 200) || undefined }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return { ok: false, error: "Trop de demandes depuis cet appareil. Réessayez dans une minute." };
    if (!res.ok) return { ok: false, error: errMessage(data, "Envoi impossible pour le moment. Réessayez.") };
    let wa = "";
    try {
      const s = await fetch(`${API_URL}/beta-access/status?app=mobooci`, { headers: { Accept: "application/json", ...relayHeaders(false) }, cache: "no-store" });
      wa = s.ok ? String((await s.json())?.whatsapp ?? "") : "";
    } catch { /* n° par défaut */ }
    return { ok: true, whatsappUrl: earlyAccessWhatsappUrl(wa, d) };
  } catch {
    return { ok: false, error: "Service indisponible pour le moment. Réessayez plus tard." };
  }
}
