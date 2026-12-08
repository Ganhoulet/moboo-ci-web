"use server";

import { authedFetch } from "@/lib/server-api";

/** Demande d'avis après le séjour ou l'événement : état, envoi par l'équipe, envoi de test. */
export interface ReviewRequestStatus {
  status: string; channel: string | null; channelLabel: string | null; sentAt: string | null;
  sentCount: number; manual: boolean; sentBy: string | null; reviewed: boolean;
}
export interface ReviewRequestOverview {
  enabled: boolean; delayHours: number; tokenDays: number;
  channels: { email: boolean; whatsapp: boolean; sms: boolean };
  last30: { sent: number; reviewed: number };
}
export type ReviewRequestScope = "admin" | "am";

const base = (scope: ReviewRequestScope) => (scope === "am" ? "/site/admin/am/review-requests" : "/site/admin/review-requests");
const errMsg = (d: any, fb: string) => (Array.isArray(d?.message) ? d.message[0] : d?.message) || (typeof d?.error?.message === "string" ? d.error.message : "") || fb;

/** Date et canal de la demande d'avis pour une liste de réservations (« stay:<id> », « event:<id> »). */
export async function getReviewRequestStatus(keys: string[], scope: ReviewRequestScope = "admin"): Promise<Record<string, ReviewRequestStatus>> {
  if (!keys.length) return {};
  const { ok, data } = await authedFetch(`${base(scope)}/status?keys=${encodeURIComponent(keys.slice(0, 200).join(","))}`, { method: "GET" });
  return ok && data && typeof data === "object" ? (data as Record<string, ReviewRequestStatus>) : {};
}

export async function getReviewRequestOverview(): Promise<ReviewRequestOverview | null> {
  const { ok, data } = await authedFetch("/site/admin/review-requests", { method: "GET" });
  return ok && data ? (data as ReviewRequestOverview) : null;
}

export async function sendReviewRequestAction(key: string, scope: ReviewRequestScope = "admin"): Promise<{ ok: boolean; error?: string; status?: ReviewRequestStatus }> {
  const { ok, data } = await authedFetch(`${base(scope)}/send`, { method: "POST", body: JSON.stringify({ key }) });
  if (!ok) return { ok: false, error: errMsg(data, "Envoi impossible.") };
  return { ok: true, status: data as ReviewRequestStatus };
}

export async function sendReviewRequestTestAction(to: string, kind: "stay" | "event"): Promise<{ ok: boolean; error?: string; results?: { label: string; ok: boolean }[]; link?: string }> {
  const { ok, data } = await authedFetch("/site/admin/review-requests/test", { method: "POST", body: JSON.stringify({ to, kind }) });
  if (!ok) return { ok: false, error: errMsg(data, "Envoi impossible.") };
  return { ok: !!data?.ok, results: data?.results ?? [], link: data?.link, error: data?.ok ? undefined : "Aucun canal n’a accepté le message." };
}
