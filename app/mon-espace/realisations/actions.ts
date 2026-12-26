"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import { getSession } from "@/lib/session";

const err = (d: any) => (Array.isArray(d?.error?.message) ? d.error.message.join(" ") : d?.error?.message ?? d?.message) || "Action impossible.";

async function call(path: string, method: string, body?: unknown) {
  const r = await authedFetch(`/site/me/deals${path}`, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const u = getSession()?.username;
  if (r.ok && u) revalidatePath(`/pro/${u}`);
  if (r.ok) revalidatePath("/mon-espace", "layout");
  return r.ok ? { ok: true as const, data: r.data } : { ok: false as const, error: err(r.data) };
}

export async function markListing(listingId: string, input: Record<string, unknown>) { return call(`/listing/${listingId}`, "POST", input); }
/** Confrères qui diffusent déjà cette annonce (collaboration acceptée). */
export async function dealPartners(listingId: string): Promise<{ id: string; name: string }[]> {
  const r = await authedFetch(`/site/me/deals/listing/${encodeURIComponent(listingId)}/partners`, { method: "GET" });
  return r.ok && Array.isArray(r.data) ? r.data : [];
}
/** Affaire déclarée par un confrère : elle ne compte que si je confirme. */
export async function answerDeal(id: string, ok: boolean) { return call(`/${id}/answer`, "POST", { ok }); }
export async function addDeal(input: Record<string, unknown>) { return call("", "POST", input); }
export async function updateDeal(id: string, input: Record<string, unknown>) { return call(`/${id}`, "PUT", input); }
export async function removeDeal(id: string) { return call(`/${id}`, "DELETE"); }
/** Clients qui ont écrit pour cette annonce : à inviter à donner leur avis. */
export async function dealClients(id: string): Promise<{ id: string; name: string; date: string }[]> {
  const r = await authedFetch(`/site/me/deals/${encodeURIComponent(id)}/clients`, { method: "GET" });
  return r.ok && Array.isArray(r.data) ? r.data : [];
}
/** Invite le client de cette affaire à noter le professionnel et à confirmer l'affaire. */
export async function inviteDealClient(id: string, who: { inquiryId?: string; name?: string; phone?: string; email?: string }) {
  const r = await authedFetch("/site/me/review-invites", { method: "POST", body: JSON.stringify({ ...who, dealId: id }) });
  if (!r.ok) return { ok: false as const, error: err(r.data) };
  const d = await authedFetch("/site/me/deals", { method: "GET" });
  return { ok: true as const, channelLabel: r.data?.channelLabel as string | undefined, certified: r.data?.certified === true, data: d.ok ? d.data : null };
}
