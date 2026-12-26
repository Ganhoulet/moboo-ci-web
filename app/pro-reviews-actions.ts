"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

const msg = (d: any, fallback: string) => (Array.isArray(d?.message) ? d.message[0] : d?.message) || (typeof d?.error?.message === "string" ? d.error.message : "") || fallback;

/** Noter un agent / une agence (avis certifié, partagé avec l'application). */
export async function submitProReviewAction(ref: string, body: Record<string, unknown>, path: string): Promise<{ ok: boolean; status?: string; message?: string; error?: string }> {
  // Lien d'invitation (jeton) : avis sans connexion, une seule fois.
  const url = body.token ? `/site/pros/${encodeURIComponent(ref)}/reviews/guest` : `/site/me/pros/${encodeURIComponent(ref)}/reviews`;
  const { ok, status, data } = await authedFetch(url, { method: "POST", body: JSON.stringify(body) });
  if (status === 401) return { ok: false, error: "Connectez-vous pour donner votre avis." };
  if (!ok) return { ok: false, error: msg(data, "Envoi impossible.") };
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true, status: data?.status, message: data?.message };
}

/** Réponse publique de l'agent à un avis reçu (Mon espace → Avis). */
export async function replyReviewAction(id: string, reply: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/reviews/${encodeURIComponent(id)}/reply`, { method: "POST", body: JSON.stringify({ reply }) });
  if (!ok) return { ok: false, error: msg(data, "Réponse non enregistrée.") };
  revalidatePath("/mon-espace/avis");
  return { ok: true };
}

// ─── Invitation à noter un agent ou une agence ─────────────────────────────

export interface ProInviteCheck { eligible: boolean; certified: boolean; reason: string | null; client_nom: string; qualites: { cle: string; libelle: string }[]; projets: { cle: string; libelle: string }[]; affaire?: { titre: string; lieu: string; type: string } | null }

/** Lien d'invitation (?avis=1&t=<jeton>) : peut-on noter ce pro sans connexion ? */
export async function proInviteAction(ref: string, token: string): Promise<ProInviteCheck> {
  const { ok, data } = await authedFetch(`/site/pros/${encodeURIComponent(ref)}/review-invite?t=${encodeURIComponent(token)}`, { method: "GET" });
  if (!ok || !data) return { eligible: false, certified: false, reason: msg(data, "Lien d’avis invalide."), client_nom: "", qualites: [], projets: [] };
  return data as ProInviteCheck;
}

export type ProInviteScope = "me" | "admin" | "am";
export interface ProInviteRow { id: string; client: string; status: string; channelLabel: string | null; sentAt: string | null; sentCount: number; manual: boolean; sentBy: string | null; reviewed: boolean; certified: boolean; auto: boolean }
export interface ProInviteOverview {
  enabled: boolean; auto: boolean; delayDays: number; tokenDays: number; dailyLimit: number;
  channels: { email: boolean; whatsapp: boolean; sms: boolean }; last30: { sent: number; reviewed: number };
  pro?: { ref: string; nom: string }; items?: ProInviteRow[];
}
const inviteBase = (scope: ProInviteScope) => (scope === "me" ? "/site/me/review-invites" : scope === "am" ? "/site/admin/am/review-requests/pro" : "/site/admin/review-requests/pro");

/** Réglages, canaux branchés et (pour un pro) ses invitations envoyées. */
export async function getProInvites(scope: ProInviteScope, ref?: string): Promise<ProInviteOverview | null> {
  const { ok, data } = await authedFetch(`${inviteBase(scope)}${scope !== "me" && ref ? `?ref=${encodeURIComponent(ref)}` : ""}`, { method: "GET" });
  return ok && data ? (data as ProInviteOverview) : null;
}

/** Envoyer l'invitation à un client (par le pro lui-même, ou par l'équipe pour le pro `ref`). */
export async function sendProInviteAction(scope: ProInviteScope, dto: { ref?: string; name: string; phone?: string; email?: string; channel?: string }): Promise<{ ok: boolean; error?: string; channelLabel?: string; to?: string; certified?: boolean; list?: ProInviteOverview | null }> {
  const { ok, data } = await authedFetch(scope === "me" ? inviteBase(scope) : `${inviteBase(scope)}/send`, { method: "POST", body: JSON.stringify(dto) });
  if (!ok) return { ok: false, error: msg(data, "Invitation non envoyée.") };
  if (scope === "me") revalidatePath("/mon-espace/avis");
  return { ok: true, channelLabel: data?.channelLabel, to: data?.to, certified: data?.certified, list: await getProInvites(scope, dto.ref) };
}
