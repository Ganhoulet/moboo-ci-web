"use server";
import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

type R = { ok: boolean; error?: string; data?: any };
const BASE = "/site/admin/finance/retraits";

async function call(id: string, verb: string, body: unknown): Promise<R> {
  const { ok, data } = await authedFetch(`${BASE}/${encodeURIComponent(id)}/${verb}`, { method: "POST", body: JSON.stringify(body) });
  if (ok) revalidatePath("/admin/finances/retraits");
  const msg = Array.isArray(data?.message) ? data.message.join(" ") : data?.message;
  return ok ? { ok: true, data } : { ok: false, error: typeof msg === "string" && msg ? msg : "Action impossible." };
}

export async function unblockHostPayoutAction(id: string) { return call(id, "debloquer", { confirm: true }); }
export async function sendHostPayoutAction(id: string) { return call(id, "verser", {}); }
export async function markHostPayoutPaidAction(id: string, ref: string) { return call(id, "marquer-paye", { ref }); }
