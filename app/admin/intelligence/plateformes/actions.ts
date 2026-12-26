"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export type EtatSource = "ok" | "bloquee" | "interdite" | "erreur" | null;
export interface Source {
  id: string; nom: string; site: string; pages: string[]; actif: boolean; etat: EtatSource; message: string | null; depuis: string | null;
  points: number; periode: string | null; maj: string | null;
  /** Suivi (absent tant que l'API n'est pas à jour). */
  derniereReussie?: string | null; evolution?: Point[]; alertes?: { niveau: "attention" | "grave"; texte: string }[];
}
export interface Point { periode: string; loyer: number | null; vente: number | null; annonces: number }
export interface Chiffre { commune: string; tx: "rent" | "sale"; seg: string; median: number; p25: number; p75: number; count: number }
export interface Collecte {
  id: number; source: string; nom: string; libelle: string | null; declencheur: "auto" | "manuel" | "import" | "essai"; statut: string;
  debut: string; fin: string | null; pages: number; annonces: number; points: number; erreurs: string | null;
  lues?: number; doublons?: number; ecartees?: number; apercu?: Chiffre[] | null;
}
export interface PlateformesData {
  libelle: string; actif: boolean; frequenceMois: number; dateFixe: string | null; fusion: boolean; derniere: string | null; prochaine: string | null; enCours: boolean;
  regles: { delaiSecondes: number; pagesMax: number; pagesEssai?: number; robot: string };
  sources: Source[];
  imports: { source: string; libelle: string; points: number; periode: string | null; maj: string | null }[];
  collectes: Collecte[];
}
export interface ImportResult {
  format: string; valides: number; ecartees?: number; points: number; enregistre: boolean; nbErreurs: number;
  erreurs: { ligne: number; erreurs: string[] }[];
  apercu: { commune: string; tx: "rent" | "sale"; seg: string; median: number; count: number; periode: string }[];
}

const err = (d: any) => (Array.isArray(d?.message) ? d.message.join(" ") : d?.message) || "Action impossible.";
const PAGE = "/admin/intelligence/plateformes";

export async function getPlateformes(): Promise<PlateformesData | null> {
  const r = await authedFetch("/site/admin/intelligence/plateformes", { method: "GET", cache: "no-store" });
  return r.ok ? r.data : null;
}

export async function reglagesAction(b: Partial<{ actif: boolean; frequenceMois: number; dateFixe: string | null; fusion: boolean; sources: Record<string, boolean> }>): Promise<{ ok: boolean; error?: string }> {
  const r = await authedFetch("/site/admin/intelligence/plateformes/reglages", { method: "PUT", body: JSON.stringify(b) });
  if (r.ok) { revalidatePath(PAGE); revalidatePath("/admin/intelligence"); }
  return r.ok ? { ok: true } : { ok: false, error: err(r.data) };
}

export async function rafraichirAction(): Promise<{ ok: boolean; message?: string; error?: string }> {
  const r = await authedFetch("/site/admin/intelligence/plateformes/rafraichir", { method: "POST" });
  if (r.ok) revalidatePath(PAGE);
  return r.ok ? { ok: true, message: r.data?.message } : { ok: false, error: err(r.data) };
}

/** Essai limité d'un seul site : résultat montré dans le back-office, jamais ajouté aux estimations. */
export async function essaiAction(source: string): Promise<{ ok: boolean; message?: string; error?: string }> {
  const r = await authedFetch("/site/admin/intelligence/plateformes/essai", { method: "POST", body: JSON.stringify({ source }) });
  if (r.ok) revalidatePath(PAGE);
  return r.ok ? { ok: true, message: r.data?.message } : { ok: false, error: err(r.data) };
}

export async function importAction(b: { nom: string; csv: string; dryRun: boolean }): Promise<{ ok: true; data: ImportResult } | { ok: false; error: string }> {
  const r = await authedFetch("/site/admin/intelligence/plateformes/import", { method: "POST", body: JSON.stringify(b) });
  if (r.ok && !b.dryRun) { revalidatePath(PAGE); revalidatePath("/admin/intelligence"); }
  return r.ok ? { ok: true, data: r.data } : { ok: false, error: err(r.data) };
}

export async function supprimerAction(form: FormData): Promise<void> {
  const source = String(form.get("source") ?? "");
  if (source) await authedFetch(`/site/admin/intelligence/plateformes/sources/${encodeURIComponent(source)}`, { method: "DELETE" });
  revalidatePath(PAGE);
  revalidatePath("/admin/intelligence");
}
