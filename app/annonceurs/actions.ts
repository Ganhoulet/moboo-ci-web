"use server";

import { apiPost } from "@/lib/api";

export interface CallbackInput {
  company: string; name: string; phone: string; email: string; sector: string; budget: string; slots: string[]; message: string; website: string;
}

/** « Être rappelé » : la demande part aux account managers (et aux administrateurs par e-mail). */
export async function requestCallbackAction(input: CallbackInput): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await apiPost("/site/ads/callback", input);
    if (r.ok) return { ok: true };
    if (r.status === 429) return { ok: false, error: "Demande déjà envoyée : notre équipe vous rappelle très vite." };
    const m = r.data?.message ?? r.data?.error?.message;
    return { ok: false, error: (Array.isArray(m) ? m[0] : m) || "Envoi impossible, réessayez." };
  } catch {
    return { ok: false, error: "Envoi impossible, réessayez." };
  }
}
