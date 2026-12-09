"use server";

import { authedFetch } from "@/lib/server-api";

const err = (d: any) => { const m = d?.error?.message ?? d?.message; return (Array.isArray(m) ? m[0] : m) || "Action impossible. Réessayez."; };

/** Page du lien personnel : envoi du code puis réponse. */
export async function confirmCodeAction(token: string): Promise<{ ok: boolean; error?: string; channel?: string | null; devCode?: string }> {
  const r = await authedFetch(`/site/owner-confirm/${encodeURIComponent(token)}/code`, { method: "POST" });
  return r.ok ? { ok: true, channel: r.data?.channel, devCode: r.data?.devCode } : { ok: false, error: r.status === 429 ? "Trop de demandes : réessayez dans une minute." : err(r.data) };
}
export async function confirmAnswerAction(token: string, answer: "yes" | "no" | "partial", code?: string, keep?: string[]): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch(`/site/owner-confirm/${encodeURIComponent(token)}/answer`, { method: "POST", body: JSON.stringify({ answer, code, keep }) });
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

/** Bouton « Ce n'est pas moi » d'une annonce ou d'une page de professionnel. */
export async function notMeCodeAction(input: { targetType: string; targetId: string; phone: string }): Promise<{ ok: boolean; error?: string; channel?: string | null; devCode?: string }> {
  const r = await authedFetch("/site/owner-confirm/claim/code", { method: "POST", body: JSON.stringify(input) });
  return r.ok ? { ok: true, channel: r.data?.channel, devCode: r.data?.devCode } : { ok: false, error: r.status === 429 ? "Trop de demandes : réessayez dans une minute." : err(r.data) };
}
export async function notMeAction(input: { targetType: string; targetId: string; phone: string; code: string; details?: string }): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/owner-confirm/claim", { method: "POST", body: JSON.stringify(input) });
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
