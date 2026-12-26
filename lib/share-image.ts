import { allowedImageHost } from "@/lib/img";

/**
 * Image des liens partagés (WhatsApp, Facebook, LinkedIn…) : 1200×630, JPEG léger.
 * WhatsApp n'affiche pas les photos trop lourdes (plusieurs Mo) : /image-partage les réduit.
 */
export const SHARE_SIZE = { width: 1200, height: 630 };

/** Image Moboo par défaut (pages sans photo). */
export const DEFAULT_SHARE = { url: "/opengraph-image", ...SHARE_SIZE, alt: "Moboo.ci : louer, acheter et réserver en Côte d’Ivoire" };

/** Première photo utilisable d'une fiche, réduite pour le partage ; sinon l'image Moboo. */
export function sharePhoto(photos: (string | null | undefined)[] | null | undefined, alt: string) {
  const src = (photos ?? []).find((p): p is string => !!p && /^https?:\/\//i.test(p));
  if (!src) return [DEFAULT_SHARE];
  let known = false;
  try { known = allowedImageHost(new URL(src).hostname); } catch { /* adresse invalide */ }
  return known ? [{ url: `/image-partage?u=${encodeURIComponent(src)}`, ...SHARE_SIZE, alt }] : [{ url: src, alt }];
}

/** Carte d'une page de recherche (« Appartements à louer à Cocody · 347 annonces »). */
export const shareCard = (slug: string, alt: string) => [{ url: `/image-partage?p=${encodeURIComponent(slug)}`, ...SHARE_SIZE, alt }];

const money = (n: number) => `${Math.round(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;

/** Lignes de la carte : seulement les chiffres connus (rien d'inventé, pas de « 0 annonce »). */
export function cardLines(d: { count: number; unit?: "month" | "night" | null; median?: number | null; min?: number | null }): { count: string | null; price: string | null } {
  return {
    count: d.count > 0 ? `${d.count} annonce${d.count > 1 ? "s" : ""} en ligne` : null,
    price: d.unit === "night" ? (d.min ? `Dès ${money(d.min)} la nuit` : null)
      : d.median ? (d.unit === "month" ? `Loyer médian : ${money(d.median)} / mois` : `Prix médian : ${money(d.median)}`) : null,
  };
}
