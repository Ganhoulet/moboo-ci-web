"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

export interface DemoStatus {
  exists: boolean; active: boolean; email: string; host: string; name: string | null;
  refreshedAt: string | null; lastLoginAt: string | null; bookings: number; apartments: number;
  /** Une connexion par rôle (gérant, comptable, personnel) ; absent sur un ancien serveur. */
  logins?: { role: string; name: string; login: string; how: "email" | "phone" }[];
}
export type DemoState = { ok: boolean; message: string } | null;

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error?.message || fallback;

export async function getDemo() {
  const { ok, data } = await authedFetch("/site/admin/demo-resi", { method: "GET" });
  return ok ? (data as DemoStatus) : null;
}

/** Créer le compte, ou le remettre à neuf (mot de passe inchangé s'il est laissé vide). */
export async function resetDemo(_: DemoState, form: FormData): Promise<DemoState> {
  const password = String(form.get("password") ?? "").trim();
  const creating = form.get("mode") === "create";
  const { ok, data } = await authedFetch("/site/admin/demo-resi/reset", { method: "POST", body: JSON.stringify(password ? { password } : {}) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath("/admin/utilisateurs/demo-resi");
  return { ok: true, message: creating ? "Compte créé : il est prêt à être présenté." : password ? "Compte remis à neuf, nouveau mot de passe enregistré." : "Compte remis à neuf." };
}

export async function setDemoActive(_: DemoState, form: FormData): Promise<DemoState> {
  const active = form.get("active") === "1";
  const { ok, data } = await authedFetch("/site/admin/demo-resi/active", { method: "POST", body: JSON.stringify({ active }) });
  if (!ok) return { ok: false, message: errMsg(data, "L’opération n’a pas abouti. Réessayez.") };
  revalidatePath("/admin/utilisateurs/demo-resi");
  return { ok: true, message: active ? "Connexion rétablie." : "Connexion coupée." };
}
