// Emplacements publicitaires façon Zillow : accueil, fiche d'annonce, meublés / séjour,
// guides, espace propriétaire / agent, e-mails d'alerte. Tarifs lus dans les réglages (API).
import { API_URL } from "./api";
import { relayHeaders } from "./relay";

export type SlotId = "home_leaderboard" | "listing_mpu" | "stay_mpu" | "guide_mpu" | "pro_mpu" | "email_banner";
export type AdType = "rent" | "sale" | "furnished";

export interface SlotFormat { w: number; h: number; label: string }
export interface SlotOffer {
  id: SlotId; label: string; where: string; enabled: boolean;
  formats: { main: SlotFormat; mobile?: SlotFormat };
  perZone: boolean; perSend: boolean;
  month: number; cpm: number; max: number; emailsPerSend: number;
  monthNet: number; cpmNet: number;
}
export interface SlotCatalog { enabled: boolean; review: boolean; launch: { pct: number; until: string | null } | null; slots: SlotOffer[] }

export interface SlotAd {
  id: string; title: string | null; text: string | null; imageUrl: string | null; imageMobileUrl: string | null;
  ctaLabel: string | null; ctaUrl: string | null; badge: string;
}

export const SLOT_ORDER: SlotId[] = ["home_leaderboard", "listing_mpu", "stay_mpu", "guide_mpu", "pro_mpu", "email_banner"];
export const SLOT_SHORT: Record<string, string> = {
  home_leaderboard: "Accueil", listing_mpu: "Fiche d’annonce", stay_mpu: "Meublés / Séjour", guide_mpu: "Guides",
  pro_mpu: "Espace pro", email_banner: "E-mails d’alerte", site_banner: "Site", app_banner: "Application",
};
export const TYPE_LABEL: Record<AdType, string> = { rent: "Location", sale: "Vente", furnished: "Meublés" };

/** Catalogue public des emplacements (prix, formats, remise de lancement). */
export async function getSlotCatalog(): Promise<SlotCatalog | null> {
  try {
    const r = await fetch(`${API_URL}/site/ads/slots`, { next: { revalidate: 60 }, headers: { Accept: "application/json", ...relayHeaders(false) }, signal: AbortSignal.timeout(4000) });
    return r.ok ? ((await r.json()) as SlotCatalog) : null;
  } catch {
    return null;
  }
}

/** Formats par défaut (si l'API ne répond pas) : servent au dessin des encarts. */
export const SLOT_FORMATS: Record<SlotId, { main: SlotFormat; mobile?: SlotFormat }> = {
  home_leaderboard: { main: { w: 970, h: 250, label: "Ordinateur 970 × 250" }, mobile: { w: 320, h: 100, label: "Mobile 320 × 100" } },
  listing_mpu: { main: { w: 300, h: 250, label: "Pavé 300 × 250" } },
  stay_mpu: { main: { w: 300, h: 250, label: "Pavé 300 × 250" } },
  guide_mpu: { main: { w: 300, h: 250, label: "Pavé 300 × 250" } },
  pro_mpu: { main: { w: 300, h: 250, label: "Pavé 300 × 250" } },
  email_banner: { main: { w: 600, h: 150, label: "Bandeau e-mail 600 × 150" } },
};
