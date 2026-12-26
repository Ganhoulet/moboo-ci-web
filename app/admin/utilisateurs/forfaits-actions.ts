"use server";

// Back-office › fiche utilisateur › Forfaits : toutes les applications au même endroit.
import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

type R<T = unknown> = { ok: boolean; error?: string; data?: T };
const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

export interface MoboociSub { id: string; packageName: string; listings: number; featured: number; featuredUsed: number; startsAt: string; endsAt: string; status: string }
export interface ProPlanInfo { wpId: number; name: string; sharedWithAgency: string | null; plan: string; active: boolean; expiresAt: string | null; edlCredits: number }
export interface OrgPlan {
  id: string; name: string; apps: string[]; residences: number; enforced: boolean;
  /** Catalogue de forfaits appliqué au compte, et s'il a été fixé par l'équipe. */
  planApp?: "resi" | "event"; planAppForced?: boolean;
  plan: string | null; planName: string | null; status: string | null; state: string | null; endsAt: string | null; inGrace: boolean;
  /** Durée du forfait : MONTHLY, QUARTERLY (3 mois), SEMESTER (6 mois), ANNUAL (1 an). */
  cycle?: string | null;
  customPrice: number | null; discountPercent: number | null; note: string | null;
}
export interface ClientPlans {
  mobooci: { current: MoboociSub | null; history: MoboociSub[] };
  pro: ProPlanInfo | null;
  orgs: OrgPlan[];
  catalog: {
    resiEvent: { code: string; name: string; monthlyPrice: number; annualPrice?: number; maxApartments: number }[];
    event?: { code: string; name: string; monthlyPrice: number; annualPrice?: number; maxApartments: number }[];
    pro: { key: string; label: string; price: number }[];
    mobooci: { id: string; name: string; price: number; durationDays: number; listings: number }[];
  };
}

const base = (id: string) => `/site/admin/users/${encodeURIComponent(id)}/forfaits`;

export async function getClientPlans(id: string): Promise<ClientPlans | null> {
  const { ok, data } = await authedFetch(base(id), { method: "GET" });
  return ok ? (data as ClientPlans) : null;
}

async function post(id: string, path: string, body: unknown, fallback: string): Promise<R> {
  const { ok, data } = await authedFetch(`${base(id)}${path}`, { method: "POST", body: JSON.stringify(body ?? {}) });
  if (!ok) return { ok: false, error: errMsg(data, fallback) };
  revalidatePath(`/admin/utilisateurs/${id}`);
  return { ok: true, data };
}

export const assignMoboociAction = async (id: string, input: { packageId: string; mode: "paid" | "offered"; method?: string }) =>
  post(id, "/mobooci", input, "Attribution impossible.");
export const stopMoboociAction = async (id: string) => post(id, "/mobooci/stop", {}, "Arrêt impossible.");
export const setProPlanAction = async (id: string, input: { plan: string; days: number; edlCredits?: number }) =>
  post(id, "/pro", input, "Changement impossible.");
export const setOrgAccessAction = async (id: string, orgId: string, input: { plan?: string; days?: number; until?: string; note?: string }) =>
  post(id, `/org/${encodeURIComponent(orgId)}/access`, input, "Changement impossible.");
/** Forfait 1 an : offre spéciale, jamais proposée au client dans les applications. */
export const activateOrgAnnualAction = async (id: string, orgId: string, input: { plan: string; amount: number; note?: string }) =>
  post(id, `/org/${encodeURIComponent(orgId)}/annuel`, input, "Activation impossible.");
export const setOrgCatalogAction = async (id: string, orgId: string, app: "resi" | "event" | "auto") =>
  post(id, `/org/${encodeURIComponent(orgId)}/catalogue`, { app }, "Changement impossible.");
export const setOrgTermsAction = async (id: string, orgId: string, input: { customMonthlyPrice?: number; discountPercent?: number; note?: string }) =>
  post(id, `/org/${encodeURIComponent(orgId)}/terms`, input, "Enregistrement impossible.");
