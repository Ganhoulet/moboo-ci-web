"use server";

import { API_URL } from "@/lib/api";
import { loginText } from "@/lib/resi-login";

export interface AccessDone { ok: boolean; error?: string; login?: string; resi?: boolean; download?: string }

/** Enregistre le mot de passe choisi depuis le lien reçu (une seule fois, 7 jours). */
export async function choosePasswordAction(token: string, password: string): Promise<AccessDone> {
  try {
    const r = await fetch(`${API_URL}/site/resi-access/${encodeURIComponent(token)}`, {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ password }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: (Array.isArray(d?.message) ? d.message[0] : d?.message) || "Mot de passe non enregistré." };
    return { ok: true, login: loginText(d.login) || undefined, resi: d.resi, download: d.download };
  } catch {
    return { ok: false, error: "Connexion impossible, réessayez dans un instant." };
  }
}
