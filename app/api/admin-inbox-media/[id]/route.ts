// Photo, vocal ou document reçu sur WhatsApp : relayé depuis l'API (le jeton Meta ne quitte jamais le serveur).
import { API_URL } from "@/lib/api";
import { relayHeaders } from "@/lib/relay";
import { getAccessToken } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const token = getAccessToken();
  if (!token) return new Response("Connexion requise.", { status: 401 });
  const r = await fetch(`${API_URL}/site/admin/inbox/media/${encodeURIComponent(params.id)}`, {
    headers: { ...relayHeaders(true), Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!r.ok) return new Response("Pièce indisponible.", { status: r.status === 404 ? 404 : 502 });
  return new Response(r.body, {
    headers: {
      "Content-Type": r.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
