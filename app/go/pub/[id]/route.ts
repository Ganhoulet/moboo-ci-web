import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";

/** Clic sur une publicité d'e-mail (bandeau 600 × 150) : compté par l'API, puis page de l'annonceur. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let target = "/";
  if (/^[0-9a-f-]{36}$/i.test(params.id)) {
    try {
      const slot = req.nextUrl.searchParams.get("e") || "email_banner";
      const r = await fetch(`${API_URL}/site/ads/go/${params.id}?e=${encodeURIComponent(slot)}`, { cache: "no-store", headers: { Accept: "application/json", ...relayHeaders(false) } });
      if (r.ok) target = (await r.json()).url || "/";
    } catch { /* API indisponible : accueil */ }
  }
  const url = /^https?:\/\//.test(target) ? target : new URL(target.startsWith("/") ? target : "/", req.url).toString();
  return NextResponse.redirect(url, 302);
}
