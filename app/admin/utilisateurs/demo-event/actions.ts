"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export interface DemoEventProfil {
  cle: string; libelle: string; nom: string; email: string; exists: boolean; active: boolean;
  lastLoginAt: string | null; refreshedAt: string | null; gerant: string; telephone: string;
  equipe: { role: string; nom: string; code: string; telephone: string | null }[];
  counts: { ventes: number; reservations: number; commandes: number };
}
export interface DemoEventStatus { exists: boolean; active: boolean; refreshedAt: string | null; profils: DemoEventProfil[] }
export type DemoState = { ok: boolean; message: string } | null;

const BASE = "/site/admin/demo-event";
const PAGE = "/admin/utilisateurs/demo-event";
const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error?.message || fallback;

export async function getDemo() {
  const { ok, data } = await authedFetch(BASE, { method: "GET" });
  return ok ? (data as DemoEventStatus) : null;
}

/** Créer les cinq comptes, ou les remettre à neuf (mot de passe inchangé s'il est laissé vide). */
export async function resetDemo(_: DemoState, form: FormData): Promise<DemoState> {
  const password = String(form.get("password") ?? "").trim();
  const creating = form.get("mode") === "create";
  const { ok, data } = await authedFetch(`${BASE}/reset`, { method: "POST", body: JSON.stringify(password ? { password } : {}) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath(PAGE);
  return { ok: true, message: creating ? "Les cinq comptes sont prêts : connectez-vous dans Moboo Event avec l’e-mail du métier à présenter." : password ? "Remis à neuf, nouveau mot de passe enregistré." : "Remis à neuf." };
}

export async function setDemoActive(_: DemoState, form: FormData): Promise<DemoState> {
  const active = form.get("active") === "1";
  const { ok, data } = await authedFetch(`${BASE}/active`, { method: "POST", body: JSON.stringify({ active }) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath(PAGE);
  return { ok: true, message: active ? "Connexion rétablie." : "Connexion coupée." };
}
