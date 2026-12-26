import { localFirst } from "@/lib/city-pages";
import { espacesPage, listListingsPage, residencesPage, type Property } from "@/lib/property";
import type { SeoPage } from "@/lib/seo";
import { withNightPrices, type SeoBottom } from "@/lib/seo-bottom";
import { getPriceIndex, getZoneStays } from "@/lib/stays";

// Données d'une page de recherche, communes à la page et à son image de partage.

/** Annonces de la page (mêmes appels dans les métadonnées et la page : une seule requête). */
export async function pageListings(page: SeoPage): Promise<{ items: Property[]; total: number }> {
  const f = page.filters ?? {};
  // Anciennes pages réglées sur 9 : au moins 18. Lieu précisé : on lit plus large pour mettre ses annonces en premier.
  const show = Math.max(page.perPage || 0, 18);
  try {
    const res = f.transaction === "furnished"
      ? await residencesPage({ q: f.q, perPage: show, priceMax: f.priceMax })
      : f.transaction === "event"
        ? await espacesPage({ q: f.q, perPage: show, priceMax: f.priceMax })
        : await listListingsPage({
            transaction: f.transaction === "rent" || f.transaction === "sale" ? f.transaction : undefined,
            propertyType: f.propertyType, q: f.q, priceMin: f.priceMin, priceMax: f.priceMax, bedrooms: f.bedrooms,
            perPage: f.q && !page.sort ? Math.max(show, 48) : show, sort: page.sort ?? undefined,
          });
    return { items: (page.sort ? res.items : localFirst(res.items, f.q)).slice(0, show), total: res.total };
  } catch {
    return { items: [], total: 0 }; // annonces indisponibles : la page et son texte restent affichés
  }
}

/** Page « meublés » : prix réels à la nuit du lieu (indice des prix de la nuitée). */
export async function furnishedBottom(tx: string | undefined, b: SeoBottom | null): Promise<SeoBottom | null> {
  if (!b || tx !== "furnished") return b;
  const idx = await getPriceIndex();
  if (!idx) return b;
  const row = !b.zone || b.zone.level === "pays" ? { night: idx.national.night, byType: {} as Record<string, { median: number }> } : idx.communes.find((c) => c.slug === b.zone!.slug);
  if (row?.night && row.night.count >= 3) return withNightPrices(b, row.night, row.byType?.STUDIO?.median ? row.byType.STUDIO : null);
  // Quartier (Angré, Riviera…) : prix des résidences du lieu, à partir de 5 logements.
  const night = b.zone && b.zone.level !== "pays" ? (await getZoneStays(b.zone.slug))?.night : null;
  return night && night.count >= 5 ? withNightPrices(b, night) : b;
}

export const shortTitle = (t: string) => t.replace(/ : prix, annonces et vie de quartier$/, "");
