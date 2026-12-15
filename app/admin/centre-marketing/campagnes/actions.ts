"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export type ListingKind = "rent" | "sale" | "land" | "furnished" | "event";
export type FollowIf = "not_opened" | "not_clicked" | "not_read" | "not_delivered" | "all";
/** Message B d'un test : objet et texte (e-mail), modèle et variables (WhatsApp). */
export interface AbVariant { subject?: string; body?: string; waTemplate?: string; waLanguage?: string; waVars?: string[] }
export interface Audience {
  source?: "site" | "clients" | "hosts" | "seekers" | "followup" | "accounts";
  /** Comptes cochés dans Back-office › Utilisateurs. */
  accountIds?: string[];
  /** Relance : campagne d'origine et condition (pas ouvert, pas lu…). */
  fromBroadcast?: string; followIf?: FollowIf; clientKind?: "stay" | "event" | "all"; bookedWithinDays?: number; hostApp?: "resi" | "event" | "all";
  accountTypes?: string[]; places?: string[]; verified?: "yes" | "no" | "any"; listings?: "with" | "without" | "any";
  signedUpWithinDays?: number; inactiveDays?: number; activeWithinDays?: number;
  /** Ciblage par bien : annonceurs qui ont en ligne ce type de bien, à ces endroits. */
  listingKinds?: ListingKind[]; listingPlaces?: string[];
  /** Personnes qui cherchent un bien. */
  seekKind?: "rent" | "sale" | "furnished" | "any"; budgetMin?: number; budgetMax?: number; seekWithinDays?: number;
}
/** Bien mis en avant (fiche e-mail, carte du carrousel WhatsApp). */
export interface CampaignListing { id: string; title: string; price: string; commune: string; photo: string | null; photoOk: boolean; url: string; path: string; kind: string }
export interface Campaign {
  id?: string; name: string; channel: "email" | "whatsapp" | "sms" | "push"; audience: Audience;
  subject: string; body: string; waTemplate: string; waLanguage: string; waVars: string[]; pushApp: "resi" | "event"; link: string;
  /** WhatsApp : image d'en-tête (https://… ou « auto » = photo du 1er bien), fin des liens des boutons. */
  waHeader?: string; waButtons?: string[];
  listingIds?: string[];
  /** Test de deux messages : part des destinataires testée (0 = pas de test), délai, mesure, message B. */
  abPercent?: number; abHours?: number; abMetric?: string; abVariant?: AbVariant | null;
}
export interface CampaignRow extends Campaign {
  id: string; status: "draft" | "scheduled" | "sending" | "paused" | "sent" | "cancelled"; nextAt?: string | null; note?: string | null; scheduledAt: string | null; startedAt: string | null; finishedAt: string | null;
  total: number; sent: number; failed: number; createdAt: string; createdBy: string | null;
}
export interface CampaignDetail extends CampaignRow {
  /** Accusés WhatsApp ; null : canal sans accusé. Absents tant que l'API n'est pas à jour. */
  tracking?: { delivered?: number; read?: number; undelivered?: number; opened?: number; clicked?: number } | null; cost?: number;
  counts: { pending: number; held?: number; sent: number; failed: number }; errors: { address: string; error: string | null }[]; variables: Record<string, string>;
  listings?: CampaignListing[];
  ab?: { percent: number; hours: number; metric: string; decideAt: string | null; winner: "A" | "B" | null; A: { sent: number; hits: number }; B: { sent: number; hits: number } } | null;
  parent?: { id: string; name: string; channel: string } | null;
  followUps?: { id: string; name: string; channel: string; status: string }[];
  followIf?: FollowIf[];
}

/** Coût estimé d'une campagne WhatsApp ou SMS (FCFA). */
export interface Estimate { category: string | null; unit: number; units: number; cost: number; priced: boolean; left: number | null; budget: number; days: number; perDay: number | null }
export interface Preview { count: number; excluded: number; sample: { nom: string; ville: string; recherche?: string }[]; estimate?: Estimate | null; listings?: CampaignListing[] }

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";
const done = () => revalidatePath("/admin/centre-marketing/campagnes", "layout");

export async function listCampaigns(): Promise<{ items: CampaignRow[]; variables: Record<string, string> } | null> {
  const r = await authedFetch("/site/admin/broadcasts", { method: "GET" });
  return r.ok ? r.data : null;
}
export async function getCampaign(id: string): Promise<CampaignDetail | null> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}`, { method: "GET" });
  return r.ok ? r.data : null;
}
export async function previewAction(c: Pick<Campaign, "channel" | "audience" | "pushApp" | "body" | "waTemplate" | "listingIds">): Promise<Preview | null> {
  const r = await authedFetch("/site/admin/broadcasts/preview", { method: "POST", body: JSON.stringify(c) });
  return r.ok ? r.data : null;
}
export async function searchListingsAction(q: { q?: string; kind?: string; place?: string }): Promise<CampaignListing[] | null> {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const r = await authedFetch(`/site/admin/broadcasts/listings${qs ? `?${qs}` : ""}`, { method: "GET" });
  return r.ok && Array.isArray(r.data) ? r.data : null;
}
export async function saveCampaignAction(c: Campaign): Promise<{ ok: boolean; id?: string; error?: string }> {
  const r = c.id
    ? await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(c.id)}`, { method: "PATCH", body: JSON.stringify(c) })
    : await authedFetch("/site/admin/broadcasts", { method: "POST", body: JSON.stringify(c) });
  if (r.ok) done();
  return r.ok ? { ok: true, id: r.data.id } : { ok: false, error: err(r.data) };
}
export async function testCampaignAction(c: Campaign, to: string): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/broadcasts/test", { method: "POST", body: JSON.stringify({ campaign: c, to }) });
  return r.ok ? r.data : { ok: false, error: err(r.data) };
}
export async function sendCampaignAction(id: string, at: string | null): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}/send`, { method: "POST", body: JSON.stringify({ at }) });
  if (r.ok) done();
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
export async function cancelCampaignAction(id: string): Promise<void> {
  await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}/cancel`, { method: "POST" });
  done();
}
export async function resumeCampaignAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}/resume`, { method: "POST" });
  done();
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
export async function duplicateCampaignAction(id: string): Promise<{ id?: string }> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
  done();
  return r.ok ? { id: r.data.id } : {};
}
export async function deleteCampaignAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}`, { method: "DELETE" });
  done();
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}
export async function followUpAction(id: string, channel: string, followIf: FollowIf): Promise<{ id?: string; error?: string }> {
  const r = await authedFetch(`/site/admin/broadcasts/${encodeURIComponent(id)}/follow-up`, { method: "POST", body: JSON.stringify({ channel, followIf }) });
  done();
  return r.ok ? { id: r.data.id } : { error: err(r.data) };
}
