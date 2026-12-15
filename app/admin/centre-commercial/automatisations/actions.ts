"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export interface CheckSettings { enabled: boolean; template: string; language: string; olderThanDays: number; againDays: number; perDay: number; hour: number; lastRun?: string }
export interface ChecksOverview {
  settings: CheckSettings; template: { ok: boolean; reason?: string }; useOn: boolean; waiting: number;
  stats: { sent: number; noAnswer: number; available: number; taken: number; failed: number };
  recent: { id: string; listingId: string; title: string; phone: string; status: "sent" | "available" | "taken" | "failed"; error: string | null; createdAt: string; answeredAt: string | null }[];
}

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";
const done = () => revalidatePath("/admin/centre-commercial/automatisations");

export async function getChecks(): Promise<ChecksOverview | null> {
  const r = await authedFetch("/site/admin/listing-checks", { method: "GET" });
  return r.ok ? r.data : null;
}
export async function saveChecksAction(s: Partial<CheckSettings>): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/listing-checks", { method: "PUT", body: JSON.stringify(s) });
  done();
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
export async function runChecksAction(): Promise<{ ok: boolean; text: string }> {
  const r = await authedFetch("/site/admin/listing-checks/run", { method: "POST" });
  done();
  return r.ok ? { ok: true, text: `${r.data.sent} message(s) envoyé(s)${r.data.failed ? `, ${r.data.failed} échec(s)` : ""}.${r.data.note ? ` ${r.data.note}` : ""}` } : { ok: false, text: err(r.data) };
}
export async function testChecksAction(phone: string): Promise<{ ok: boolean; text: string }> {
  const r = await authedFetch("/site/admin/listing-checks/test", { method: "POST", body: JSON.stringify({ phone }) });
  return r.ok && r.data.ok ? { ok: true, text: "Essai envoyé : appuyez sur un bouton dans WhatsApp, la réponse arrive ici sans changer l’annonce." } : { ok: false, text: r.ok ? r.data.error : err(r.data) };
}
