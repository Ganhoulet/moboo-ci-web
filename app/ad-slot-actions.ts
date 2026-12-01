"use server";

import { API_URL, apiPost } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";
import type { SlotAd } from "@/lib/ad-slots";

const SLOTS = ["home_leaderboard", "listing_mpu", "stay_mpu", "guide_mpu", "pro_mpu"];

/** Publicité d'un emplacement (rotation côté API, jamais en cache). */
export async function loadAdSlot(slot: string, zone?: string, type?: string): Promise<SlotAd | null> {
  if (!SLOTS.includes(slot)) return null;
  try {
    const p = new URLSearchParams({ ...(zone ? { zone } : {}), ...(type ? { type } : {}) });
    const r = await fetch(`${API_URL}/site/ads/slot/${slot}?${p}`, { cache: "no-store", headers: { Accept: "application/json", ...relayHeaders(true) }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) return null;
    return ((await r.json()) as { item: SlotAd | null }).item ?? null;
  } catch {
    return null;
  }
}

/** Vue (réellement à l'écran) ou clic, compté par emplacement. */
export async function trackAdSlot(id: string, slot: string, event: "view" | "click") {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !SLOTS.includes(slot)) return;
  try { await apiPost(`/site/ads/slot/${slot}/track`, { id, event }); } catch { /* best-effort */ }
}
