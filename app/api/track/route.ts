import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";
import { isRobot } from "@/lib/real-visitor";
import "@/lib/client-ip";

/**
 * Clic « Appeler » / « WhatsApp » sur une fiche (envoyé par sendBeacon, même
 * origine) → relayé au moteur pour les statistiques de l'annonceur.
 */
async function relay(path: string, payload: unknown) {
  try {
    await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...relayHeaders(true) },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch { /* statistique best-effort */ }
}

const ID = /^[\w-]{6,64}$/;

export async function POST(req: NextRequest) {
  let body: { listingId?: string; channel?: string; kind?: string; ids?: unknown; commune?: unknown; username?: unknown; src?: unknown } = {};
  try { body = JSON.parse(await req.text()); } catch { /* corps invalide */ }
  // Partage, apparitions dans les résultats, vue de page pro (statistiques enrichies).
  if (body.kind === "share") {
    if (!body.listingId || !ID.test(body.listingId)) return NextResponse.json({ ok: false }, { status: 400 });
    await relay("/site/track/share", { listingId: body.listingId });
    return NextResponse.json({ ok: true });
  }
  if (body.kind === "view") {
    if (!body.listingId || !ID.test(body.listingId)) return NextResponse.json({ ok: false }, { status: 400 });
    // Vrai navigateur : pas un robot, et le cookie posé à l'ouverture de la fiche est revenu.
    if (!isRobot(req.headers.get("user-agent")) && req.cookies.has("moboo_did")) await relay("/site/track/view", { listingId: body.listingId });
    return NextResponse.json({ ok: true });
  }
  if (body.kind === "impressions") {
    const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string" && ID.test(x)).slice(0, 60) : [];
    if (ids.length) await relay("/site/track/impressions", { ids, commune: typeof body.commune === "string" ? body.commune.slice(0, 120) : null });
    return NextResponse.json({ ok: true });
  }
  if (body.kind === "pro-view") {
    // src : provenance d'un lien de profil partagé (?src=whatsapp|facebook|qr|copie|partage), vérifiée par le moteur.
    const src = typeof body.src === "string" && /^[a-z]{2,12}$/.test(body.src) ? body.src : undefined;
    if (typeof body.username === "string" && /^[\w.-]{2,60}$/.test(body.username)) await relay("/site/track/pro-view", { username: body.username, ...(src ? { src } : {}) });
    return NextResponse.json({ ok: true });
  }
  if (body.kind === "pro-share") {
    if (typeof body.username === "string" && /^[\w.-]{2,60}$/.test(body.username)) await relay("/site/track/pro-share", { username: body.username });
    return NextResponse.json({ ok: true });
  }
  if (body.kind === "pro-contact") {
    if (typeof body.username === "string" && /^[\w.-]{2,60}$/.test(body.username) && (body.channel === "call" || body.channel === "whatsapp")) await relay("/site/track/pro-contact", { username: body.username, channel: body.channel });
    return NextResponse.json({ ok: true });
  }
  const { listingId, channel } = body;
  if (!listingId || !ID.test(listingId) || (channel !== "call" && channel !== "whatsapp")) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const ref = typeof (body as any).ref === "string" && /^[a-z2-9]{6,12}$/.test((body as any).ref) ? (body as any).ref : undefined;
  await relay(`/marketplace/listings/${encodeURIComponent(listingId)}/contact-click`, { channel, ...(ref ? { ref } : {}) });
  return NextResponse.json({ ok: true });
}
