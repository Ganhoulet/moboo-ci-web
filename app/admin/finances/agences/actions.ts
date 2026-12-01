"use server";
import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

type R = { ok: boolean; error?: string; data?: any };
const BASE = "/site/admin/finance/agences";

async function call(path: string, method: string, body?: unknown): Promise<R> {
  const { ok, data } = await authedFetch(path, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  if (ok) revalidatePath("/admin/finances/agences");
  const msg = Array.isArray(data?.message) ? data.message.join(" ") : data?.message;
  return ok ? { ok: true, data } : { ok: false, error: typeof msg === "string" && msg ? msg : "Action impossible." };
}

export async function setAgencyAccountAction(orgId: string, input: { method: string; number: string; name: string }) {
  return call(`${BASE}/${encodeURIComponent(orgId)}/compte`, "PUT", input);
}
export async function linkAgencyJekoAction(orgId: string, phone: string) {
  return call(`${BASE}/${encodeURIComponent(orgId)}/jeko`, "POST", { phone });
}
export async function refreshAgencyJekoAction(orgId: string) {
  return call(`${BASE}/${encodeURIComponent(orgId)}/jeko/refresh`, "POST", {});
}
export async function unlinkAgencyJekoAction(orgId: string) {
  return call(`${BASE}/${encodeURIComponent(orgId)}/jeko`, "DELETE");
}
export async function reverseRentAction(id: number) {
  const r = await call(`${BASE}/loyers/${id}/reverser`, "POST", {});
  if (r.ok && r.data?.message && !["PAID", "PROCESSING"].includes(r.data?.status)) return { ok: false, error: r.data.message };
  return r;
}
