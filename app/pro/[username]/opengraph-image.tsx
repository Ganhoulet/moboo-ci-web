import { ImageResponse } from "next/og";
import { proCardImage } from "@/lib/pro-og-card";
import { getPro } from "@/lib/api";
import { getProReviews } from "@/lib/pro-reviews";

/**
 * Aperçu d'un profil partagé (WhatsApp, Facebook, LinkedIn…) : photo de l'agent ou de
 * l'agence, nom, nombre d'annonces en ligne et note des avis, sur le bleu Moboo.
 */
export const alt = "Profil professionnel sur Moboo.ci";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

/** Photo en data URL (PNG / JPEG seulement : le moteur d'image ne lit pas le WebP). null sinon. */
async function photo(url: string | null) {
  if (!url) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: 3600 } });
    const type = (r.headers.get("content-type") || "").split(";")[0].trim();
    if (!r.ok || !/^image\/(png|jpe?g)$/.test(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length < 4_000_000 ? `data:${type};base64,${buf.toString("base64")}` : null;
  } catch {
    return null;
  }
}

export default async function ProOpengraphImage({ params }: { params: { username: string } }) {
  const p = await getPro(params.username);
  if (!p) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1e40af", color: "#ffffff", fontSize: 110, fontWeight: 800 }}>Moboo.ci</div>,
      size,
    );
  }
  const [r, avatar] = await Promise.all([getProReviews(p.username).catch(() => null), photo(p.avatarUrl)]);
  const agg = r?.aggregates?.nb_avis && r.aggregates.assez_d_avis ? r.aggregates : null;
  return proCardImage({
    name: p.name, username: p.username, avatar,
    role: p.profile?.title || p.position || (p.accountType === "entreprise" ? "Agence immobilière" : "Agent immobilier"),
    zone: (p.serviceAreas ?? []).slice(0, 3).join(" · ") || p.commune || p.city || "Côte d’Ivoire",
    listings: Math.max((p.stats?.activeSale ?? 0) + (p.stats?.activeRent ?? 0), p.listings?.length ?? 0),
    rating: agg ? { note: agg.note_globale, count: agg.nb_avis } : null,
  });
}
