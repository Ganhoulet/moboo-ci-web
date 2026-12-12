"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

/* ─── Back-office › Marketing › Ambassadeurs ─── */

export interface AdminAmbSettings {
  enabled: boolean; openToAll: boolean; minListings: number; paidCounts: boolean; windowDays: number; qualifyDays: number;
  holdDays: number; rewardCredits: number; rewardDays: number; rewardPackageId: string | null; welcomeCredits: number; monthlyCap: number;
}
export interface AdminAmbassador {
  id: string; code: string; status: string; note: string | null; createdAt: string; createdBy: string | null;
  account: { id: string; name: string; phone: string; username: string | null; type: string } | null;
  visits: number; signups: number; active: number; review: number; credits: number;
}
export interface AdminReferral {
  id: string; status: string; statusLabel: string; reason: string | null; flags: { key: string; label: string }[];
  account: { id: string; name: string; phone: string; username: string | null; phoneVerified: boolean } | null;
  ambassador: { id: string; name: string; code: string } | null;
  listings: number; createdAt: string; qualifiedAt: string | null; releaseAt: string | null; rewardedAt: string | null;
  rewardCredits: number; rewardDays: number; welcomeCredits: number; decidedBy: string | null;
}

const errMsg = (data: any, fallback: string) => {
  const m = (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error?.message;
  return typeof m === "string" && m && !/^Cannot (GET|POST|PUT|DELETE)\b/.test(m) ? m : fallback;
};
type Res = { ok: true; data?: any } | { ok: false; error: string };
const done = (r: { ok: boolean; data: any }, fallback: string): Res => {
  if (r.ok) revalidatePath("/admin/ambassadeurs");
  return r.ok ? { ok: true, data: r.data } : { ok: false, error: errMsg(r.data, fallback) };
};

export async function getAmbassadorsAdmin() {
  const [list, settings, refs] = await Promise.all([
    authedFetch("/site/admin/ambassadors", { method: "GET" }),
    authedFetch("/site/admin/ambassadors/settings", { method: "GET" }),
    authedFetch("/site/admin/ambassadors/referrals", { method: "GET" }),
  ]);
  if (!list.ok || !settings.ok) return null;
  return {
    totals: list.data.totals as { ambassadors: number; signups: number; active: number; review: number; credits: number },
    items: list.data.items as AdminAmbassador[],
    settings: settings.data.settings as AdminAmbSettings,
    packages: settings.data.packages as { id: string; name: string; price: number; durationDays: number }[],
    referrals: (refs.ok ? refs.data.items : []) as AdminReferral[],
  };
}

export async function saveAmbSettingsAction(values: Partial<AdminAmbSettings>): Promise<Res> {
  return done(await authedFetch("/site/admin/ambassadors/settings", { method: "PUT", body: JSON.stringify(values) }), "Réglages non enregistrés.");
}
export async function addAmbassadorAction(who: string, code: string, note: string): Promise<Res> {
  return done(await authedFetch("/site/admin/ambassadors", { method: "POST", body: JSON.stringify({ who, code: code || undefined, note }) }), "Ambassadeur non ajouté.");
}
export async function updateAmbassadorAction(id: string, values: { status?: string; code?: string; note?: string }): Promise<Res> {
  return done(await authedFetch(`/site/admin/ambassadors/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(values) }), "Modification impossible.");
}
export async function decideReferralAction(id: string, decision: "approve" | "reject", reason?: string): Promise<Res> {
  return done(await authedFetch(`/site/admin/ambassadors/referrals/${encodeURIComponent(id)}/decide`, { method: "POST", body: JSON.stringify({ decision, reason }) }), "Décision non enregistrée.");
}
export async function runAmbassadorsAction(): Promise<Res> {
  return done(await authedFetch("/site/admin/ambassadors/run", { method: "POST", body: "{}" }), "Vérification impossible pour le moment.");
}
