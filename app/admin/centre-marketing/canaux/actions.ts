"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export interface MessagingConfig {
  sms: {
    provider: "auto" | "orange" | "twilio" | "infobip" | "http" | "none"; marketing: boolean; plainText: boolean; optOut: boolean;
    orange: { clientId: string; clientSecret: string; sender: string; senderName: string };
    twilio: { accountSid: string; authToken: string; from: string };
    infobip: { baseUrl: string; apiKey: string; from: string };
    http: { url: string; method: "POST" | "GET"; headers: string; body: string; okPattern: string };
  };
  whatsapp: { phoneId: string; accessToken: string; apiVersion: string; wabaId: string; language: string; verifyToken: string; uses?: Record<string, boolean> };
}
export interface MessagingStatus {
  email: { ready: boolean };
  sms: { provider: string | null; label: string | null; marketing: boolean; plainText: boolean; optOut: boolean };
  whatsapp: { ready: boolean };
  optouts: Record<string, number>;
}
export interface WaUseView {
  key: string; group: string; label: string; help: string; on: boolean; freeText?: boolean;
  templates: { label?: string; category: "AUTHENTICATION" | "UTILITY" | "MARKETING"; body: string; examples?: string[]; name: string; suggested: string; editable: boolean }[];
}
export interface WaTemplateItem { name: string; status: string; language: string; category: string; body: string; variables: number }
export interface MessagingView {
  /** Absent tant que l'API n'est pas à jour. */
  waUses?: WaUseView[];
  config: MessagingConfig; status: MessagingStatus; webhookUrl: string; stopUrl: string;
  waSuggestions: { name: string; usage: string; category: string; body: string; vars: string[] }[];
  smsSuggestions: { usage: string; text: string }[];
}

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";

export async function getMessaging(): Promise<MessagingView | null> {
  const r = await authedFetch("/site/admin/messaging", { method: "GET" });
  return r.ok ? r.data : null;
}
export async function saveMessagingAction(config: MessagingConfig): Promise<{ ok: boolean; error?: string; config?: MessagingConfig; status?: MessagingStatus }> {
  const r = await authedFetch("/site/admin/messaging", { method: "PUT", body: JSON.stringify(config) });
  if (r.ok) revalidatePath("/admin/centre-marketing", "layout");
  return r.ok ? { ok: true, ...r.data } : { ok: false, error: err(r.data) };
}
export async function testSmsAction(to: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/messaging/test-sms", { method: "POST", body: JSON.stringify({ to, text }) });
  return r.ok ? r.data : { ok: false, error: err(r.data) };
}
export async function testWhatsappAction(to: string, template: string, vars: string[]): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/messaging/test-whatsapp", { method: "POST", body: JSON.stringify({ to, template, vars }) });
  return r.ok ? r.data : { ok: false, error: err(r.data) };
}
export async function listWaTemplatesAction(): Promise<{ ok: boolean; error?: string; items: WaTemplateItem[] }> {
  const r = await authedFetch("/site/admin/messaging/whatsapp-templates", { method: "GET" });
  return r.ok ? r.data : { ok: false, error: err(r.data), items: [] };
}

export interface WaHealthView {
  ok: boolean; phone: { number: string; name: string; status: string; nameStatus: string } | null;
  problems: { level: "block" | "warn"; where: string; what: string; fix?: string; meta?: string }[];
  receipts: { subscribed: boolean | null; lastAt: string | null };
}
/** Diagnostic WhatsApp : ce que Meta reproche au numéro, au compte ou à l'entreprise. */
export async function getWaHealthAction(): Promise<{ ok: boolean; error?: string; health?: WaHealthView }> {
  const r = await authedFetch("/site/admin/messaging/whatsapp-health", { method: "GET" });
  return r.ok ? { ok: true, health: r.data } : { ok: false, error: err(r.data) };
}
/** Abonne Moboo aux accusés de réception de Meta. */
export async function subscribeWaReceiptsAction(): Promise<{ ok: boolean; error?: string; health?: WaHealthView }> {
  const r = await authedFetch("/site/admin/messaging/whatsapp-subscribe", { method: "POST", body: "{}" });
  return r.ok ? r.data : { ok: false, error: err(r.data) };
}

/** Nom du modèle Meta utilisé pour un usage. */
export async function setWaUseTemplateAction(use: string, index: number, name: string): Promise<{ ok: boolean; error?: string; waUses?: WaUseView[] }> {
  const r = await authedFetch("/site/admin/messaging/whatsapp-use-template", { method: "POST", body: JSON.stringify({ use, index, name }) });
  return r.ok ? { ok: true, ...r.data } : { ok: false, error: err(r.data) };
}

export interface OtpLogRow {
  id: string; phone: string; channel: string | null; delivery: string | null; source: "site" | "app";
  createdAt: string; used: boolean; purpose: string;
}
export interface OtpLog { page: number; pages: number; total: number; last24: Record<string, number>; rows: OtpLogRow[] }

/** Journal des codes de vérification (canal, essais, erreurs des fournisseurs). */
export async function getOtpLog(params: Record<string, string | undefined>): Promise<OtpLog | null> {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  const r = await authedFetch(`/site/admin/messaging/otp-log${qs ? `?${qs}` : ""}`, { method: "GET" });
  return r.ok ? (r.data as OtpLog) : null;
}
