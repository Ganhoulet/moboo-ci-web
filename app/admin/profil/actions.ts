"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import { getSession, setProfile } from "@/lib/session";
import type { SiteAccount } from "@/lib/api";
import type { AdminPrefs } from "@/lib/bo-theme";

type Result = { ok: boolean; error?: string };
const fail = (data: any, fallback: string): Result => {
  const m = data?.error?.message ?? data?.message;
  return { ok: false, error: (Array.isArray(m) ? m[0] : m) || fallback };
};

async function refreshSnapshot() {
  const me = await authedFetch("/site/auth/me", { method: "GET" });
  if (me.ok && me.data?.id) setProfile(me.data as SiteAccount);
  revalidatePath("/", "layout");
}

export async function saveTeamIdentityAction(input: { firstName: string; lastName: string; username: string; whatsapp: string; bio: string; avatarUrl: string; jobTitle: string }): Promise<Result> {
  if (!getSession()) return { ok: false, error: "Votre session a expiré : reconnectez-vous." };
  const { jobTitle, ...profile } = input;
  const a = await authedFetch("/site/auth/me", { method: "PATCH", body: JSON.stringify(profile) });
  if (!a.ok) return fail(a.data, "Enregistrement impossible.");
  const b = await authedFetch("/site/auth/team-profile", { method: "PATCH", body: JSON.stringify({ jobTitle }) });
  await refreshSnapshot();
  return b.ok ? { ok: true } : fail(b.data, "La fonction n’a pas pu être enregistrée.");
}

export async function saveTeamPrefsAction(prefs: Partial<AdminPrefs>): Promise<Result> {
  const r = await authedFetch("/site/auth/team-profile", { method: "PATCH", body: JSON.stringify({ prefs }) });
  if (!r.ok) return fail(r.data, "Enregistrement impossible.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function sendTeamEmailCodeAction(email: string): Promise<Result> {
  const r = await authedFetch("/site/auth/team-profile/email/send", { method: "POST", body: JSON.stringify({ email }) });
  return r.ok ? { ok: true } : fail(r.data, "Le code n’a pas pu être envoyé.");
}

export async function confirmTeamEmailAction(email: string, code: string): Promise<Result> {
  const r = await authedFetch("/site/auth/team-profile/email/confirm", { method: "POST", body: JSON.stringify({ email, code }) });
  if (!r.ok) return fail(r.data, "Code incorrect ou expiré.");
  await refreshSnapshot();
  return { ok: true };
}
