"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

const msg = (d: any, f: string) => (Array.isArray(d?.message) ? d.message[0] : d?.message) || (Array.isArray(d?.error?.message) ? d.error.message[0] : d?.error?.message) || f;

export interface AmSaleInput {
  clientPhone: string; slot: string; title: string; imageUrl: string; imageMobileUrl?: string; ctaLabel: string; ctaUrl: string;
  zones: string[]; types: string[]; billing: "month" | "cpm" | "send"; months: number; units: number; sendPayLink: boolean;
}
export type AmSaleResult =
  | { ok: false; error: string }
  | { ok: true; needTopup: true; client: string; balance: number; price: number; missing: number; paymentUrl: string | null }
  | { ok: true; needTopup: false; client: string; price: number; endsAt: string | null };

/** Account manager : créer et activer une campagne d'emplacement pour un client (vente directe). */
export async function amSellSlotAction(input: AmSaleInput): Promise<AmSaleResult> {
  const r = await authedFetch("/site/admin/am/ads/placements", { method: "POST", body: JSON.stringify(input) });
  if (!r.ok) return { ok: false, error: msg(r.data, "Vente impossible.") };
  if (r.data?.needTopup) {
    return { ok: true, needTopup: true, client: r.data.client, balance: r.data.balance, price: r.data.price, missing: r.data.missing, paymentUrl: r.data.payment?.paymentUrl ?? null };
  }
  revalidatePath("/admin/publicite");
  return { ok: true, needTopup: false, client: r.data.client, price: r.data.price, endsAt: r.data.campaign?.endsAt ?? null };
}

/** Créa envoyée par l'account manager (même contrôle et recadrage que pour l'annonceur). */
export async function amUploadCreativeAction(image: string, slot: string, variant: "main" | "mobile") {
  const r = await authedFetch("/site/me/ads/creative", { method: "POST", body: JSON.stringify({ image, slot, variant }) });
  if (!r.ok) return { ok: false, error: msg(r.data, "Image refusée.") } as const;
  return { ok: true, url: r.data.url as string, note: (r.data.note ?? null) as string | null } as const;
}
