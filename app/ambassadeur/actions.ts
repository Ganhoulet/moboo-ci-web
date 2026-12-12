"use server";

import { cookies } from "next/headers";
import { apiPost } from "@/lib/api";
import { authedFetch } from "@/lib/server-api";
import { AMB_COOKIE, type MyAmbassador } from "@/lib/ambassador";

/** Clic sur le lien d'un ambassadeur : gardé dans un cookie jusqu'à l'inscription. */
export async function recordVisitAction(code: string, src?: string | null): Promise<void> {
  const r = await apiPost(`/site/ambassadors/${encodeURIComponent(code)}/visit`, { src: src || undefined }).catch(() => null);
  if (!r?.ok || typeof r.data?.visitId !== "string") return;
  // Premier lien cliqué gardé (un deuxième ambassadeur ne « vole » pas l'invitation).
  if (cookies().get(AMB_COOKIE)?.value) return;
  const days = Number(r.data.windowDays) || 60;
  cookies().set(AMB_COOKIE, r.data.visitId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: days * 86_400 });
}

/** Après l'inscription : rattache le compte à l'ambassadeur, puis oublie le clic. */
export async function claimAmbassadorAction(): Promise<{ attached: boolean; ambassador?: string; welcomeCredits?: number; minListings?: number }> {
  const visitId = cookies().get(AMB_COOKIE)?.value;
  if (!visitId) return { attached: false };
  const { ok, status, data } = await authedFetch("/site/me/ambassador/claim", { method: "POST", body: JSON.stringify({ visitId }) });
  // Pas connecté : on garde le clic pour plus tard.
  if (status === 401) return { attached: false };
  cookies().delete(AMB_COOKIE);
  return ok && data?.attached ? { attached: true, ambassador: data.ambassador, welcomeCredits: data.welcomeCredits, minListings: data.minListings } : { attached: false };
}

export async function getMyAmbassador(): Promise<MyAmbassador | null> {
  const { ok, data } = await authedFetch("/site/me/ambassador", { method: "GET" });
  return ok ? (data as MyAmbassador) : null;
}

export async function joinAmbassadorAction(): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch("/site/me/ambassador/join", { method: "POST", body: "{}" });
  const m = data?.error?.message ?? data?.message;
  return ok ? { ok: true } : { ok: false, error: typeof m === "string" && !/^Cannot /.test(m) ? m : "Impossible pour le moment." };
}
