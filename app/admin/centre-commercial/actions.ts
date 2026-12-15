"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export type Channel = "whatsapp" | "email" | "sms";
export interface Totals { sent: number; delivered: number; read: number; failed: number; cost: number }
export interface OutboxSettings {
  waMarketing: number; waUtility: number; waAuthentication: number; waService: number; sms: number;
  monthlyBudget: number; waDailyCap: number; fromHour: number; toHour: number;
}
export interface Overview {
  days: number; since: string | null;
  channels: Record<Channel, Totals>;
  uses: (Totals & { channel: Channel; use: string; label: string })[];
  byDay: { day: string; whatsapp: number; email: number; sms: number; cost: number }[];
  running: { id: string; name: string; channel: string; status: string; total: number; sent: number; failed: number; scheduledAt: string | null; nextAt: string | null; note: string | null }[];
  budget: OutboxSettings & { spent: number; spentAll: number; reached24h: number; metaLimit: number | null; freeReplies: { used: number; max: number } };
  automations: { nudges: string[]; journeys: string[] };
  ready: { whatsapp: boolean; whatsappCampaigns: boolean; whatsappNudges: boolean; whatsappJourneys: boolean; sms: boolean; smsCampaigns: boolean; smsLabel: string | null; email: boolean };
  optouts: Record<string, number>;
}
export interface LogRow {
  id: string; at: string; channel: Channel; use: string; label: string; category: string | null; to: string; template: string | null; campaignId: string | null;
  units: number; cost: number; status: "sent" | "delivered" | "read" | "failed"; error: string | null; deliveredAt: string | null; readAt: string | null;
}
export interface WaButton { type: string; text: string; url?: string; dynamic: boolean }
/** Forme d'un modèle : image d'en-tête, boutons, carrousel (absente tant que l'API n'est pas à jour). */
export interface WaShape { header: string | null; buttons: WaButton[]; cards: number; cardVars: number; cardButtons: WaButton[] }
export interface WaTemplate { name: string; status: string; language: string; category: string; body: string; variables: number; shape?: WaShape }
export interface WaSuggestion { name: string; usage: string; category: string; body: string; vars: string[]; buttons?: string[]; header?: string; button?: string }
export interface Templates { ok: boolean; error?: string; items: WaTemplate[]; missing: WaSuggestion[]; suggestions: WaSuggestion[] }

export async function getOverview(days = "30"): Promise<Overview | null> {
  const r = await authedFetch(`/site/admin/commercial/overview?days=${encodeURIComponent(days)}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getLog(q: Record<string, string | undefined>): Promise<{ page: number; pages: number; total: number; rows: LogRow[] } | null> {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const r = await authedFetch(`/site/admin/commercial/log${qs ? `?${qs}` : ""}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getTemplates(): Promise<Templates | null> {
  const r = await authedFetch("/site/admin/commercial/templates", { method: "GET" });
  return r.ok ? r.data : null;
}
export async function saveBudgetAction(s: Record<keyof OutboxSettings, string>): Promise<{ ok: boolean; error?: string; settings?: OutboxSettings }> {
  const r = await authedFetch("/site/admin/commercial/settings", { method: "PUT", body: JSON.stringify(s) });
  if (r.ok) revalidatePath("/admin/centre-commercial", "layout");
  return r.ok ? { ok: true, settings: r.data } : { ok: false, error: r.data?.error?.message ?? r.data?.message ?? "Action impossible." };
}
