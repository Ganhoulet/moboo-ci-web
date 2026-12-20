"use server";

// Back-office › fiche utilisateur : réservations, avis, messages reçus, accès Moboo Event et Moboo Pro.
import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import type { AccessChannel, AccessSent } from "../backoffice-actions";

export interface FicheBooking { key: string; kind: "stay" | "event"; ref: string; title: string; start: string; end: string; amount: number; paid: number; stage: string; stageLabel: string }
export interface FicheReview { id: string; rating: number; author: string; comment: string; status: string; replied: boolean; target: string; createdAt: string }
export interface FicheMessage { kind: "campaign" | "journey" | "nudge" | "message"; title: string; channel: string; status: "pending" | "sent" | "delivered" | "read" | "clicked" | "failed"; at: string; campaignId?: string }
/** Chaque bloc vaut null si le rôle ne permet pas de le voir (ou s'il est en panne : `errors`). */
export interface UserActivity {
  asClient: { total: number; items: FicheBooking[] } | null;
  asHost: { total: number; items: FicheBooking[] } | null;
  reviews: { average: number | null; approved: number; receivedTotal: number; received: FicheReview[]; writtenTotal: number; written: FicheReview[] } | null;
  messages: { items: FicheMessage[]; optOut: string[] } | null;
  inbox: { conversation: { id: string; status: string; unread: number; lastMessageAt: string; assignedName: string | null } | null } | null;
  errors: string[];
}
export type AppKey = "event" | "pro";
export interface AppAccess { ready: boolean; login: string | null; used: boolean; blocked: string | null; espaces?: number; lastSeenAt?: string | null }
export type UserApps = Record<AppKey, AppAccess>;

const base = (id: string) => `/site/admin/users/${encodeURIComponent(id)}`;

export async function getUserActivity(id: string): Promise<UserActivity | null> {
  const { ok, data } = await authedFetch(`${base(id)}/activity`, { method: "GET" });
  return ok ? (data as UserActivity) : null;
}

export async function getUserApps(id: string): Promise<UserApps | null> {
  const { ok, data } = await authedFetch(`${base(id)}/apps`, { method: "GET" });
  return ok ? (data as UserApps) : null;
}

export async function openAppAction(id: string, app: AppKey, channel: AccessChannel): Promise<{ ok: boolean; error?: string; data?: AccessSent }> {
  const { ok, data } = await authedFetch(`${base(id)}/apps/${app}/access`, { method: "POST", body: JSON.stringify({ channel }) });
  if (!ok) return { ok: false, error: (Array.isArray(data?.message) ? data.message[0] : data?.message) || "Accès impossible." };
  revalidatePath(`/admin/utilisateurs/${id}`);
  return { ok: true, data: data as AccessSent };
}
