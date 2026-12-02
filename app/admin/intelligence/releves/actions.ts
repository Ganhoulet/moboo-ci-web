"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export interface Releve { key: string; label: string; total: number; maj: string | null }
export interface Demande { id: string; le: string; par: string | null; zones: string[]; note: string; statut: "en_attente" | "traitee" }
export interface RelevesData {
  periodeMois: 3 | 6 | 12; dernier: Releve | null; prochain: string | null; joursRestants: number; enRetard: boolean; bientot: boolean;
  releves: Releve[]; demandes: Demande[]; zones: string[];
}

const err = (d: any) => (Array.isArray(d?.message) ? d.message.join(" ") : d?.message) || "Action impossible.";

export async function getReleves(): Promise<RelevesData | null> {
  const r = await authedFetch("/site/admin/intelligence/releves", { method: "GET", cache: "no-store" });
  return r.ok ? r.data : null;
}

export async function setPeriodeAction(periodeMois: number): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/intelligence/releves/reglages", { method: "PUT", body: JSON.stringify({ periodeMois }) });
  if (r.ok) revalidatePath("/admin/intelligence/releves");
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

export async function demanderReleveAction(zones: string[], note: string): Promise<{ ok: boolean; texte?: string; error?: string }> {
  const r = await authedFetch("/site/admin/intelligence/releves/demandes", { method: "POST", body: JSON.stringify({ zones, note }) });
  if (r.ok) revalidatePath("/admin/intelligence/releves");
  return r.ok ? { ok: true, texte: r.data.texte } : { ok: false, error: err(r.data) };
}

export async function majDemandeAction(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const statut = String(form.get("statut") ?? "");
  if (id) await authedFetch(`/site/admin/intelligence/releves/demandes/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ statut }) });
  revalidatePath("/admin/intelligence/releves");
}
