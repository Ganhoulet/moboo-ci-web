"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import type { ContenuData } from "./types";

const BASE = "/site/admin/marche-blocs";
const PAGE = "/admin/intelligence/contenu";
type Res = { ok: boolean; error?: string };

const err = (d: any) => (Array.isArray(d?.message) ? d.message.join(" ") : d?.message) || "Action impossible.";
async function act(path: string, method: string, body?: unknown): Promise<Res> {
  const r = await authedFetch(`${BASE}${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  if (r.ok) revalidatePath(PAGE);
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

export async function getContenu(): Promise<ContenuData | null> {
  const r = await authedFetch(BASE, { method: "GET", cache: "no-store" });
  return r.ok ? r.data : null;
}
export const saveBlocAction = async (ref: string | null, bloc: unknown) => act(ref ? `/${encodeURIComponent(ref)}` : "", ref ? "PUT" : "POST", bloc);
export const visibleBlocAction = async (ref: string, visible: boolean) => act(`/${encodeURIComponent(ref)}/visible`, "PUT", { visible });
export const accesBlocAction = async (ref: string, acces: string) => act(`/${encodeURIComponent(ref)}/acces`, "PUT", { acces });
export const ordreBlocsAction = async (onglet: string, refs: string[]) => act("/ordre", "PUT", { onglet, refs });
export const deleteBlocAction = async (ref: string) => act(`/${encodeURIComponent(ref)}`, "DELETE");
export async function imageBlocAction(data: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  const r = await authedFetch(`${BASE}/image`, { method: "POST", body: JSON.stringify({ data }) });
  return r.ok && r.data?.url ? { ok: true, url: r.data.url } : { ok: false, error: err(r.data) };
}
