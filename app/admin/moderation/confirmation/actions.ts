"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import type { OcEvent, OcItem, OcRow, OcSendResult, OcSettings } from "@/lib/owner-confirm";

const BASE = "/site/admin/owner-confirm";
const err = (d: any) => { const m = d?.error?.message ?? d?.message; return (Array.isArray(m) ? m[0] : m) || "Action impossible."; };

export async function getOcList(q: Record<string, string | undefined>): Promise<{ total: number; page: number; pages: number; rows: OcRow[]; refreshedAt: string | null; refreshing: boolean } | null> {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const r = await authedFetch(`${BASE}${qs ? `?${qs}` : ""}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getOcStats(): Promise<{ total: number; byStatus: Record<string, number>; highSuspicion: number; neverLoggedIn: number; sent: number } | null> {
  const r = await authedFetch(`${BASE}/stats`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getOcSellers(): Promise<{ id: string; name: string; total: number; listings: number; byStatus: Record<string, number>; refused: number; answered: number; refusalRate: number | null }[]> {
  const r = await authedFetch(`${BASE}/sellers`, { method: "GET" });
  return r.ok ? r.data : [];
}
export async function getOcJournal(page = 1): Promise<{ total: number; page: number; pages: number; rows: OcEvent[] } | null> {
  const r = await authedFetch(`${BASE}/journal?page=${page}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getOcSettings(): Promise<{ settings: OcSettings; channels: Record<string, boolean> } | null> {
  const r = await authedFetch(`${BASE}/settings`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getOcDetail(id: string): Promise<(OcRow & { items: OcItem[]; events: OcEvent[]; hiddenItems: { ref: string }[] }) | null> {
  const r = await authedFetch(`${BASE}/${encodeURIComponent(id)}`, { method: "GET" });
  return r.ok ? r.data : null;
}

export async function refreshOcAction(): Promise<void> {
  await authedFetch(`${BASE}/refresh`, { method: "POST" });
  revalidatePath("/admin/moderation/confirmation");
}

export async function sendOcAction(ids: string[], channel: string, force = false): Promise<{ ok: boolean; error?: string; sent?: number; failed?: number; results?: OcSendResult[] }> {
  const r = await authedFetch(`${BASE}/send`, { method: "POST", body: JSON.stringify({ ids, channel, force }) });
  revalidatePath("/admin/moderation/confirmation");
  return r.ok ? { ok: true, ...r.data } : { ok: false, error: err(r.data) };
}

export async function testOcAction(channel: string, phone: string): Promise<{ ok: boolean; error?: string; wa?: string; link?: string; body?: string; reason?: string }> {
  const r = await authedFetch(`${BASE}/test`, { method: "POST", body: JSON.stringify({ channel, phone: phone || undefined }) });
  return r.ok ? { ...r.data, ok: !!r.data?.ok, error: r.data?.ok ? undefined : r.data?.reason } : { ok: false, error: err(r.data) };
}

export async function saveOcSettingsAction(_: unknown, form: FormData): Promise<{ ok: boolean; error?: string }> {
  const v = (k: string) => String(form.get(k) ?? "");
  const body = {
    delayDays: Number(v("delayDays")), remindDaysBefore: Number(v("remindDaysBefore")), expiryAction: v("expiryAction"), defaultChannel: v("defaultChannel"),
    badge: form.get("badge") === "on", publicButton: form.get("publicButton") === "on", waTemplate: v("waTemplate"), testPhone: v("testPhone"),
    msgFirst: v("msgFirst"), msgReminder: v("msgReminder"), msgRefused: v("msgRefused"), msgConfirmed: v("msgConfirmed"), emailSubject: v("emailSubject"),
  };
  const r = await authedFetch(`${BASE}/settings`, { method: "PUT", body: JSON.stringify(body) });
  revalidatePath("/admin/moderation/confirmation");
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

export async function ocRowAction(id: string, action: "hide" | "restore" | "confirm" | "note", text?: string): Promise<{ ok: boolean; error?: string }> {
  const body = action === "note" ? { body: text } : action === "hide" ? { reason: text } : { note: text };
  const r = await authedFetch(`${BASE}/${encodeURIComponent(id)}/${action}`, { method: "POST", body: JSON.stringify(body) });
  revalidatePath(`/admin/moderation/confirmation/${id}`);
  revalidatePath("/admin/moderation/confirmation");
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
