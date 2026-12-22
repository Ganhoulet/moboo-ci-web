"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export type DemoProfile = "agent" | "agence";
export interface DemoLogin { role: string; name: string; login: string }
export interface DemoStatus {
  profile?: DemoProfile; exists: boolean; active: boolean; email: string; agent: string; name: string | null;
  logins?: DemoLogin[]; team?: string[];
  refreshedAt: string | null; lastLoginAt: string | null; edlPdfUrl: string;
  counts: { biens: number; locataires: number; baux: number; etatsDesLieux: number };
}
export type DemoState = { ok: boolean; message: string } | null;

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error?.message || fallback;

/** Chemin du compte : agent indépendant (lot 1) ou agence avec sa propriétaire et sa locataire (lot 2). */
const base = (p: unknown) => (p === "agence" ? "/site/admin/demo-pro/agence" : "/site/admin/demo-pro");

export async function getDemo(profile: DemoProfile = "agent") {
  const { ok, data } = await authedFetch(base(profile), { method: "GET" });
  return ok ? (data as DemoStatus) : null;
}

/** Créer le compte, ou le remettre à neuf (mot de passe inchangé s'il est laissé vide). */
export async function resetDemo(_: DemoState, form: FormData): Promise<DemoState> {
  const password = String(form.get("password") ?? "").trim();
  const creating = form.get("mode") === "create";
  const agence = form.get("profile") === "agence";
  const { ok, data } = await authedFetch(`${base(form.get("profile"))}/reset`, { method: "POST", body: JSON.stringify(password ? { password } : {}) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath("/admin/utilisateurs/demo-pro");
  return { ok: true, message: creating ? (agence ? "Comptes créés : l’agence, la propriétaire et la locataire sont prêtes à être présentées." : "Compte créé : il est prêt à être présenté dans Moboo Pro.") : password ? "Remis à neuf, nouveau mot de passe enregistré." : "Remis à neuf." };
}

export async function setDemoActive(_: DemoState, form: FormData): Promise<DemoState> {
  const active = form.get("active") === "1";
  const { ok, data } = await authedFetch(`${base(form.get("profile"))}/active`, { method: "POST", body: JSON.stringify({ active }) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath("/admin/utilisateurs/demo-pro");
  return { ok: true, message: active ? "Connexion rétablie." : "Connexion coupée." };
}
