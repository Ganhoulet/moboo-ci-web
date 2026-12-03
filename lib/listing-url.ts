// Adresses d'annonces descriptives : /annonce/villa-4-pieces-a-louer-riviera-cocody-<uuid>.
// L'identifiant reste à la fin (lu par la page) ; le texte devant sert à Google et aux visiteurs.

const UUID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export interface ListingUrlFields {
  id: string; title?: string | null; transaction?: string | null; listingKind?: string | null;
  quartier?: string | null; commune?: string | null; city?: string | null;
}

/** Partie descriptive : titre + « à louer / à vendre » + quartier + commune, sans mots répétés, 80 caractères max. */
export function listingSlug(l: ListingUrlFields): string {
  const tx = l.listingKind === "furnished" ? "meuble" : l.transaction === "rent" ? "a louer" : l.transaction === "sale" ? "a vendre" : "";
  const words = slugify([l.title, tx, l.quartier, l.commune || l.city].filter(Boolean).join(" ")).split("-").filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    if (seen.has(w)) continue;
    seen.add(w);
    if ([...out, w].join("-").length > 80) break;
    out.push(w);
  }
  return out.join("-");
}

/** Chemin public d'une annonce. */
export function listingPath(l: ListingUrlFields): string {
  const s = listingSlug(l);
  return `/annonce/${s ? `${s}-` : ""}${l.id}`;
}

/**
 * Lien court à partager (WhatsApp, « Partager ») : titre + référence courte, comme sur l'ancien
 * site (ex. /annonce/2-pieces-yopougon-maroc-edbe91f9). La fiche renvoie ensuite vers l'adresse
 * complète (celle que Google indexe).
 */
export function listingShortPath(l: { id: string; title?: string | null; slug?: string | null }): string {
  if (l.slug) return `/annonce/${l.slug}`;
  const words = slugify(l.title || "").split("-").filter(Boolean);
  const out: string[] = [];
  for (const w of words) {
    if ([...out, w].join("-").length > 50) break;
    out.push(w);
  }
  return `/annonce/${out.length ? `${out.join("-")}-` : ""}${l.id.slice(0, 8).toLowerCase()}`;
}

/** Adresse de partage : lien court si c'est une fiche d'annonce, sinon l'adresse telle quelle. */
export function shareUrlOf(href: string, title?: string | null, slug?: string | null): string {
  try {
    const u = new URL(href);
    const id = u.pathname.startsWith("/annonce/") ? u.pathname.match(UUID)?.[1] : null;
    if (!id) return href;
    u.pathname = listingShortPath({ id, title, slug });
    u.search = "";
    return u.toString();
  } catch {
    return href;
  }
}

/**
 * Identifiant d'annonce dans un segment d'adresse : identifiant complet en fin d'adresse,
 * sinon le segment tel quel — l'API y lit l'adresse de partage (/annonce/2-pieces-yopougon-maroc)
 * ou la référence courte des liens déjà partagés (…-edbe91f9).
 */
export function listingIdFrom(segment: string): string {
  const s = decodeURIComponent(segment || "");
  return s.match(UUID)?.[1] ?? s.toLowerCase();
}

/**
 * Adresse descriptive d'une résidence meublée : /residence/studio-meuble-abatta-cocody-<uuid>.
 * Mêmes champs dans la liste et sur la fiche (nom, commune, ville), pour une adresse unique.
 */
export function residencePath(r: { id: string; name?: string | null; commune?: string | null; city?: string | null }): string {
  const s = listingSlug({ id: r.id, title: r.name, listingKind: "furnished", commune: r.commune, city: r.city });
  return `/residence/${s ? `${s}-` : ""}${r.id}`;
}

/** Identifiant d'une résidence dans un segment d'adresse (identifiant seul ou adresse descriptive). */
export const residenceIdFrom = (segment: string) => decodeURIComponent(segment || "").match(UUID)?.[1] ?? decodeURIComponent(segment || "");
