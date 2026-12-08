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
  criteria?: Record<string, number>; context?: string; path: string;
}): Promise<{ ok: boolean; status?: string; error?: string; login?: boolean }> {
  const { path, type, id, ...rest } = input;
  const { ok, status, data } = await authedFetch("/site/me/reviews", { method: "POST", body: JSON.stringify({ targetType: type, targetId: id, ...rest }) });
  if (status === 401) return { ok: false, login: true, error: "Connectez-vous pour donner votre avis." };
  if (!ok) return { ok: false, error: msg(data, "Envoi impossible.") };
  revalidateTag(`reviews-${type}-${id}`);
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true, status: data?.status };
}
