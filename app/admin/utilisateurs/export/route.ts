import { NextResponse } from "next/server";
import { authedFetch } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/** Export des utilisateurs (Excel ou CSV) : comptes cochés (ids=…) ou filtres de la liste. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const { ok, status, data } = await authedFetch(`/site/admin/users/export?${u.searchParams}`, { method: "GET", cache: "no-store" });
  if (!ok || typeof data?.csv !== "string") {
    const msg = (Array.isArray(data?.message) ? data.message[0] : data?.message) || "Export impossible.";
    return new NextResponse(msg, { status: status === 401 || status === 403 ? status : 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new NextResponse(data.csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${String(data.filename).replace(/[^\w.-]/g, "_")}"`,
      "Cache-Control": "no-store",
    },
  });
}
