"use server";

import { authedFetch } from "@/lib/server-api";

/* ─── Back-office › Canal vidéos : vidéos d'annonces à partager sur les réseaux ─── */

export type Network = "tiktok" | "facebook" | "instagram";
export type CaptionNetwork = Network | "whatsapp";
/** night : copie prévue la nuit suivante (1 h → 6 h), prête au matin. */
export type BrandState = { status: "none" | "queued" | "processing" | "ready" | "failed"; url?: string; error?: string | null; night?: boolean };

export interface ChannelVideo {
  id: string; appId: number; title: string; status: string; transaction: string; listingKind: string;
  place: string; price: number; owner: { name: string; url: string | null; accountId: string | null } | null;
  uploadedAt: string | null; length: number | null; views: number; thumbnail: string | null; videoUrl: string; provider: string;
  brand: BrandState; brandAt: string | null; shared: Partial<Record<Network, { at: string; by: string | null }>>;
  url: string; captions: Record<CaptionNetwork, string>;
}
export interface ChannelList { page: number; perPage: number; total: number; ready: { r2: boolean; worker: boolean }; queue?: { now: number; night: number }; items: ChannelVideo[] }

const errMsg = (data: any, fallback: string) => {
  const m = (Array.isArray(data?.message) ? data.message[0] : data?.message)
    || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message);
  // Message technique du serveur (« Cannot POST … ») : jamais montré tel quel.
  return typeof m === "string" && m && !/^Cannot (GET|POST|PUT|DELETE)\b/.test(m) ? m : fallback;
};

export async function getChannel(params: Record<string, string | undefined>): Promise<ChannelList | null> {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  const { ok, data } = await authedFetch(`/site/admin/video-channel?${qs}`, { method: "GET" });
  return ok ? (data as ChannelList) : null;
}

/** Prépare (ou renvoie, si elle existe) la copie avec filigrane. */
export async function requestBrandAction(id: string): Promise<{ ok: true; brand: BrandState } | { ok: false; error: string }> {
  const { ok, data } = await authedFetch(`/site/admin/video-channel/${encodeURIComponent(id)}/brand`, { method: "POST", body: "{}" });
  return ok ? { ok: true, brand: data as BrandState } : { ok: false, error: errMsg(data, "Copie impossible pour le moment.") };
}

export async function markSharedAction(id: string, network: Network, on: boolean): Promise<{ ok: boolean; shared?: ChannelVideo["shared"]; error?: string }> {
  const { ok, data } = await authedFetch(`/site/admin/video-channel/${encodeURIComponent(id)}/shared`, { method: "PUT", body: JSON.stringify({ network, on }) });
  return ok ? { ok: true, shared: data.shared } : { ok: false, error: errMsg(data, "Enregistrement impossible.") };
}
