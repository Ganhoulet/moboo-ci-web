"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

export interface StayStep { key: string; label: string; at: string | null; done: boolean; note?: string | null }
export interface StayDetail {
  id: string; ref: string; status: string; payMode: "deposit" | "full";
  checkIn: string; checkOut: string; nights: number; persons: number; expectedArrivalTime: string | null;
  cancellationReason: string | null; replyDeadline: string | null;
  guest: { name: string; phone: string | null; email: string | null };
  beneficiary: { name: string; phone: string | null } | null;
  place: { residenceId: string; name: string; apartment: string | null; commune: string | null; caretaker: { name: string | null; phone: string } | null; caution: number };
  host: { org: string; phone: string | null; manager: { name: string; phone: string | null } | null; payout: { method: string | null; number: string; name: string | null } | null };
  money: { total: number; deposit: number; commission: number; hostPart: number; refunded: number; balanceOnSite: number; escrow: { status: string; payoutStatus: string; payoutAt: string | null; payoutRef: string | null; reference: string } | null; blocked: string | null };
  steps: StayStep[]; payoutDue: string | null;
  messages: { id: string; channel: string; status: string; createdAt: string; label: string }[];
  journal: { id: string; at: string; by: string | null; summary: string }[];
  dispute: { id: string; number: string; status: string } | null;
  actions: { remindHost: boolean; cancel: boolean; arrival: boolean };
}
export interface StayStats {
  days: number; requests: number; accepted: number; refused: number; expired: number; paid: number; noShow: number;
  acceptanceRate: number | null; payRate: number | null; medianReplyMinutes: number | null; bookedAmount: number; commission: number;
  slowHosts: { id: string; name: string; requests: number; expired: number; medianMinutes: number | null }[];
  blocked: { bookingId: string; ref: string; place: string; host: string; amount: number; reason: string }[];
}

export async function getStayDetail(id: string) {
  const { ok, data } = await authedFetch(`/site/admin/stay-bookings/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? (data as StayDetail) : null;
}

export async function getStayStats(days = 30) {
  const { ok, data } = await authedFetch(`/site/admin/stay-bookings/stats?days=${days}`, { method: "GET" });
  return ok ? (data as StayStats) : null;
}

type Result = { ok: true; info?: string } | { ok: false; error: string };

async function post(id: string, path: string, body: unknown, fallback: string): Promise<{ ok: boolean; data: any; error?: string }> {
  const { ok, data } = await authedFetch(`/site/admin/stay-bookings/${encodeURIComponent(id)}/${path}`, { method: "POST", body: JSON.stringify(body ?? {}) });
  revalidatePath(`/admin/reservations/${id}`);
  revalidatePath("/admin/reservations");
  return ok ? { ok, data } : { ok, data, error: errMsg(data, fallback) };
}

export async function remindHostAction(id: string): Promise<Result> {
  const r = await post(id, "remind-host", {}, "Relance impossible.");
  if (!r.ok) return { ok: false, error: r.error! };
  const ch: string[] = r.data?.channels ?? [];
  return { ok: true, info: ch.length ? `Hôte relancé (${ch.join(", ")}).` : "Déjà relancé sur chaque canal : appelez l’hôte." };
}

export async function cancelStayAction(id: string, reason: string): Promise<Result> {
  const r = await post(id, "cancel", { reason }, "Annulation impossible.");
  return r.ok ? { ok: true, info: "Demande annulée, le voyageur est prévenu." } : { ok: false, error: r.error! };
}

export async function recordArrivalAction(id: string, code: string): Promise<Result> {
  const r = await post(id, "arrival", { code }, "Code refusé.");
  return r.ok ? { ok: true, info: "Arrivée enregistrée : le reversement à l’hôte suit." } : { ok: false, error: r.error! };
}
