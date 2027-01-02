"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

const BASE = "/site/admin/communes";

export interface CommuneRow {
  id: string; title: string; city: string; commune: string | null; quartier: string | null; photo: string | null; online: boolean;
  choices: { to: { city: string; commune: string | null; quartier: string | null }; label: string; why: string }[];
}
export interface CommunesData {
  total: number; missing: number; unknown: number; applied: number; byCommune: { label: string; n: number }[]; sure: CommuneRow[]; check: CommuneRow[]; communes: string[];
}
type Result = { ok: boolean; error?: string; updated?: number; remaining?: number };

export async function getCommunes(): Promise<CommunesData | null> {
  const { ok, data } = await authedFetch(BASE, { method: "GET" });
  return ok ? data : null;
}

async function post(path: string, body: object): Promise<Result> {
  const { ok, data } = await authedFetch(`${BASE}/${path}`, { method: "POST", body: JSON.stringify(body) });
  if (!ok) return { ok: false, error: data?.error?.message || data?.message || "Action impossible." };
  return { ok: true, updated: data?.updated, remaining: data?.remaining };
}

/** 200 annonces par appel : l'écran rappelle tant qu'il en reste. */
export const stepCommunesAction = async (kind: "apply" | "undo") => post(kind, {});
export const chooseCommuneAction = async (id: string, body: { choice?: number; commune?: string; skip?: boolean }) => post(encodeURIComponent(id), body);
export const refreshCommunesAction = async () => { revalidatePath("/admin/immobilier/communes"); revalidatePath("/annonces"); };
