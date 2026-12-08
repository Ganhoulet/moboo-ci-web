"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authedFetch } from "@/lib/server-api";

/** Laisser un avis (compte connecté). */
export async function submitReviewAction(input: { targetType: "listing" | "pro"; targetId: string; rating: number; title?: string; comment: string; path: string }): Promise<{ ok: boolean; status?: string; error?: string }> {
  const { path, ...body } = input;
  const { ok, status, data } = await authedFetch("/site/me/reviews", { method: "POST", body: JSON.stringify(body) });
  if (status === 401) return { ok: false, error: "Connectez-vous pour donner votre avis." };
  if (!ok) return { ok: false, error: (Array.isArray(data?.message) ? data.message[0] : data?.message) || "Envoi impossible." };
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true, status: data?.status };
}

const msg = (data: any, fallback: string) => (Array.isArray(data?.message) ? data.message[0] : data?.message) || fallback;

/** Mon avis sur un meublé ou un espace (appelé depuis la fiche, qui reste en cache). */
export async function myStayReviewAction(type: "residence" | "espace", id: string): Promise<{ logged: boolean; status: string | null }> {
  const { ok, status, data } = await authedFetch(`/site/me/reviews?type=${type}&id=${encodeURIComponent(id)}`, { method: "GET" });
  if (status === 401) return { logged: false, status: null };
  return { logged: true, status: ok ? data?.review?.status ?? null : null };
}

/** Avis d'un meublé ou d'un espace : note générale, critères, contexte, texte en deux parties. */
export async function submitStayReviewAction(input: {
  type: "residence" | "espace"; id: string; rating: number; liked: string; improve?: string;
  criteria?: Record<string, number>; context?: string; path: string; token?: string;
}): Promise<{ ok: boolean; status?: string; error?: string; login?: boolean }> {
  const { path, type, id, token, ...rest } = input;
  // Lien d'invitation (&t=<jeton>) : pas de connexion, avis rattaché à la réservation.
  const { ok, status, data } = token
    ? await authedFetch("/site/reviews/guest", { method: "POST", body: JSON.stringify({ token, ...rest }) })
    : await authedFetch("/site/me/reviews", { method: "POST", body: JSON.stringify({ targetType: type, targetId: id, ...rest }) });
  if (status === 401) return { ok: false, login: true, error: "Connectez-vous pour donner votre avis." };
  if (!ok) return { ok: false, error: msg(data, "Envoi impossible.") };
  revalidateTag(`reviews-${type}-${id}`);
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true, status: data?.status };
}

/** Lien d'invitation à noter (&t=<jeton>) : encore bon, déjà utilisé ou expiré. */
export async function stayInviteAction(token: string): Promise<{ valid: boolean; reviewed: boolean; expired: boolean; status: string | null; type: string | null; targetId: string | null; firstName: string }> {
  const none = { valid: false, reviewed: false, expired: false, status: null, type: null, targetId: null, firstName: "" };
  if (!/^[se][A-Za-z0-9_-]{10,40}$/.test(token)) return none;
  const { ok, data } = await authedFetch(`/site/reviews/invite?t=${encodeURIComponent(token)}`, { method: "GET" });
  if (!ok || !data) return none;
  return { valid: !!data.valid, reviewed: !!data.reviewed, expired: !!data.expired, status: data.status ?? null, type: data.type ?? null, targetId: data.targetId ?? null, firstName: String(data.firstName ?? "") };
}
