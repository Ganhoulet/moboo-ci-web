"use server";

import { authedFetch } from "@/lib/server-api";

export type InboxFilter = "todo" | "mine" | "unassigned" | "all" | "done";
export interface InboxCounts { todo: number; mine: number; unassigned: number; unread: number }
export interface ConvRow {
  id: string; phone: string; phoneModern?: string | null; name: string | null; account: string | null; status: "open" | "done";
  assignedTo: string | null; assignedName: string | null; unread: number; lastText: string; lastDirection: "in" | "out" | "note";
  lastMessageAt: string; open24h: boolean;
}
export interface InboxList { filter: InboxFilter; page: number; pages: number; total: number; counts: InboxCounts; ready: boolean; signed?: boolean; items: ConvRow[] }
export interface InboxMessage {
  id: string; direction: "in" | "out" | "note"; kind: string; text: string; template: string | null; auto: boolean; authorName: string | null;
  status: string; error: string | null; createdAt: string; mediaId: string | null; mime: string | null; verified: boolean;
}
export interface Conversation {
  id: string; phone: string; phoneModern?: string | null; name: string | null; status: "open" | "done"; assignedTo: string | null; assignedName: string | null;
  unread: number; freeUntil: string | null; canReply: boolean; botPausedUntil: string | null; ready: boolean; optedOut: boolean;
  account: { id: string; name: string; type: string; email: string | null; since: string; listings: number } | null;
  leads: { id: string; purpose: string; propType: string; commune: string; quartier: string | null; budgetMax: number | null; createdAt: string }[];
  messages: InboxMessage[];
}
export interface QuickReply { title: string; text: string }

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";
type Res = { ok: boolean; error?: string };
const done = (r: { ok: boolean; data: any }): Res => (r.ok ? { ok: true } : { ok: false, error: err(r.data) });

export async function listConversations(q: { filter?: string; q?: string; page?: string }): Promise<InboxList | null> {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const r = await authedFetch(`/site/admin/inbox${qs ? `?${qs}` : ""}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getConversation(id: string): Promise<Conversation | null> {
  const r = await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getInboxCount(): Promise<InboxCounts | null> {
  const r = await authedFetch("/site/admin/inbox/count", { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getTeam(): Promise<{ id: string; name: string }[]> {
  const r = await authedFetch("/site/admin/inbox/team", { method: "GET" });
  return r.ok && Array.isArray(r.data) ? r.data : [];
}
export async function getQuickReplies(): Promise<QuickReply[]> {
  const r = await authedFetch("/site/admin/inbox/quick-replies", { method: "GET" });
  return r.ok && Array.isArray(r.data) ? r.data : [];
}
export async function saveQuickRepliesAction(items: QuickReply[]): Promise<Res & { items?: QuickReply[] }> {
  const r = await authedFetch("/site/admin/inbox/quick-replies", { method: "PUT", body: JSON.stringify({ items }) });
  return r.ok ? { ok: true, items: r.data } : { ok: false, error: err(r.data) };
}
export async function markReadAction(id: string): Promise<void> {
  await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}/read`, { method: "POST" });
}
export async function replyAction(id: string, text: string): Promise<Res> {
  return done(await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}/reply`, { method: "POST", body: JSON.stringify({ text }) }));
}
export async function noteAction(id: string, text: string): Promise<Res> {
  return done(await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}/note`, { method: "POST", body: JSON.stringify({ text }) }));
}
export async function templateAction(id: string, t: { template: string; language: string; vars: string[] }): Promise<Res> {
  return done(await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}/template`, { method: "POST", body: JSON.stringify(t) }));
}
export async function startAction(t: { phone: string; template: string; language: string; vars: string[] }): Promise<Res & { id?: string }> {
  const r = await authedFetch("/site/admin/inbox/start", { method: "POST", body: JSON.stringify(t) });
  return r.ok ? { ok: true, id: r.data?.id } : { ok: false, error: err(r.data) };
}
export async function updateConversationAction(id: string, body: { status?: "open" | "done"; assignedTo?: string | null; bot?: boolean }): Promise<Res> {
  return done(await authedFetch(`/site/admin/inbox/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }));
}
