"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

/** Back-office → Publicité → Bourse des demandes. */
export async function getLeadMarketAdmin() {
  const { ok, data } = await authedFetch("/site/admin/lead-market", { method: "GET" });
  return ok ? data : null;
}
export async function refundPurchaseAction(id: string) {
  const { ok } = await authedFetch(`/site/admin/lead-market/purchases/${id}/refund`, { method: "POST", body: "{}" });
  revalidatePath("/admin/publicite/bourse");
  return { ok };
}
export async function leadStatusAction(id: string, status: string) {
  const { ok } = await authedFetch(`/site/admin/lead-market/leads/${id}/status`, { method: "POST", body: JSON.stringify({ status }) });
  revalidatePath("/admin/publicite/bourse");
  return { ok };
}
/** Prévenir tous les agents du passage au payant (notification + e-mail). */
export async function announcePricingAction(): Promise<{ ok: boolean; info?: string; error?: string }> {
  const { ok, data } = await authedFetch("/site/admin/lead-market/announce", { method: "POST", body: "{}" });
  const msg = (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error?.message;
  return ok ? { ok: true, info: `${data?.agents ?? 0} agent(s) prévenu(s) dans leur espace, ${data?.emails ?? 0} e-mail(s) envoyé(s) : passage au payant ${data?.when ?? ""}.` } : { ok: false, error: msg || "Envoi impossible." };
}
