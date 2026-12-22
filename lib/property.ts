import { fromTarif } from "./espace-types";
import { listingPath, residencePath } from "./listing-url";
import { listEspaces, listListings, listResidences } from "./api";
import type { NearQuery } from "./types";

const PROPERTY_TYPE_LABEL: Record<string, string> = {
  appartement: "Appartement",
  maison: "Maison",
  villa: "Villa",
  studio: "Studio",
  terrain: "Terrain",
  bureau: "Bureau",
  magasin: "Magasin",
  autre: "Bien",
};

/** Le site couvre TOUT Moboo.ci : à louer, à vendre + le réservable (meublé/event). */
export type Transaction = "rent" | "sale" | "furnished" | "event";

export interface Property {
  /** Adresse de partage d'une annonce (/annonce/<slug>, comme WordPress). */
  shareSlug?: string | null;
  /** Recherche par rayon : distance au point choisi (km). */
  distanceKm?: number;
  id: string;
  href: string;
  title: string;
  zone: string;
  image: string | null;
  price: number | null;
  priceLabel: string; // "/ nuit", "/ mois", ""
  transaction: Transaction;
  reservable: boolean;
  meta?: string;
  /** Meublés et espaces : note moyenne et nombre d'avis approuvés (absents sans avis). */
  rating?: number;
  reviewsCount?: number;
  propertyType?: string; // pour les annonces classiques (filtre)
  bedrooms?: number | null;
  /** Back-office : en vedette, étiquettes (Exclusivité, Nouveau…). */
  featured?: boolean;
  /** Espace annonceur : vitrine premium (grand format), annonce sponsorisée (boost par zone). */
  showcase?: boolean;
  sponsored?: boolean;
  /** Label « Bien vérifié Moboo ». */
  inspected?: boolean;
  /** Centre marketing : message de conversion de la carte (données réelles). */
  signal?: { text: string; tone: "urgent" | "social" | "deal" | "info" | "trust"; icon: string } | null;
  labels?: { slug: string; label: string; color: string | null }[];
  /** Statut (back-office → Statuts) : remplace le badge de transaction s'il est défini. */
  status?: { label: string; color: string | null } | null;
  /** Coordonnées (carte des résultats). */
  lat?: number | null;
  lng?: number | null;
}

export const TRANSACTION_BADGE: Record<Transaction, string> = {
  rent: "À louer",
  sale: "À vendre",
  furnished: "Meublé",
  event: "Événementiel",
};

export const TRANSACTION_FILTERS: { key: Transaction | "all"; label: string }[] = [
  { key: "all", label: "Tout" },
  { key: "rent", label: "À louer" },
  { key: "sale", label: "À vendre" },
  { key: "furnished", label: "Meublés" },
  { key: "event", label: "Espaces" },
];

/** Distance au point recherché (recherche par rayon), reportée sur la carte du bien. */
function withDistance<T>(map: (x: T) => Property) {
  return (x: T): Property => {
    const d = (x as { distanceKm?: number }).distanceKm;
    return typeof d === "number" ? { ...map(x), distanceKm: d } : map(x);
  };
}

export interface PagedProperties {
  items: Property[];
  total: number;
  page: number;
  perPage: number;
  /** Recherche corrigée (« Cocodi » → « cocody ») quand la recherche tapée ne donnait rien. */
  correctedQuery?: string;
}

/** Libellés des types de logement Moboo Resi (enum ApartmentType). */
export const APARTMENT_TYPE_LABEL: Record<string, string> = {
  STUDIO: "Studio",
  TWO_ROOMS: "2 pièces",
  THREE_ROOMS: "3 pièces",
  VILLA: "Villa",
  PENTHOUSE: "Penthouse",
  OTHER: "Logement meublé",
};

export function apartmentLabel(type: string) {
  return APARTMENT_TYPE_LABEL[type] ?? type;
}

/** Étoiles d'une carte : seulement s'il y a au moins un avis approuvé. */
const stars = (x: { rating?: number; reviewsCount?: number }) =>
  x.reviewsCount && x.rating ? { rating: x.rating, reviewsCount: x.reviewsCount } : {};

export function mapResidence(r: import("./types").Residence): Property {
  return {
    id: `res-${r.id}`,
    href: residencePath(r),
    title: r.name,
    zone: [r.commune, r.city].filter(Boolean).join(", ") || "Côte d'Ivoire",
    image: r.photos?.[0] ?? null,
    price: r.minNightlyPrice,
    priceLabel: "/ nuit",
    transaction: "furnished" as const,
    reservable: true,
    meta: r.apartmentsCount ? `${r.apartmentsCount} logement(s)` : undefined,
    ...stars(r),
  };
}

/** Unité du prix « dès » d'un espace (une demi-journée n'est pas une journée). */
const ESPACE_UNIT: Record<string, string> = { mois: "/ mois", matinee: "la matinée", apres_midi: "l'après-midi", soiree: "la soirée", heure: "/ heure", weekend: "le week-end", forfait: "le forfait" };

export function mapEspace(e: import("./types").Espace): Property {
  const from = fromTarif(e.tarifs ?? []);
  return {
    id: `esp-${e.id}`,
    href: `/espace/${e.slug || e.id}`,
    title: e.nom,
    zone: [e.quartier, e.commune].filter(Boolean).join(", ") || "Côte d'Ivoire",
    image: e.photoPrincipaleUrl,
    price: from?.prix ?? null,
    priceLabel: from ? ESPACE_UNIT[from.type ?? ""] ?? "/ jour" : "",
    transaction: "event" as const,
    reservable: true,
    meta: `${e.capaciteMin}–${e.capaciteMax} pers.`,
    ...stars(e),
  };
}

/** Résidences meublées réservables (publiées depuis Moboo Resi), paginées. */
export async function residencesPage(opts: { q?: string; page?: number; perPage?: number; checkIn?: string; checkOut?: string; guests?: number; priceMax?: number; near?: NearQuery }): Promise<PagedProperties> {
  const { items, total, page, perPage, correctedQuery } = await listResidences({ ...opts, page: opts.page ?? 1, perPage: opts.perPage ?? 24 });
  return { items: items.map(withDistance(mapResidence)), total, page, perPage, correctedQuery };
}

/** Espaces événementiels réservables (publiés depuis Moboo Event), paginés. */
export async function espacesPage(opts: { q?: string; type?: string; page?: number; perPage?: number; date?: string; days?: number; guests?: number; priceMax?: number; near?: NearQuery }): Promise<PagedProperties> {
  const { items, total, page, perPage, correctedQuery } = await listEspaces({ ...opts, page: opts.page ?? 1, perPage: opts.perPage ?? 24 });
  return { items: items.map(withDistance(mapEspace)), total, page, perPage, correctedQuery };
}

/** Résidences proches (même commune, sinon même ville), hors résidence courante. */
export async function similarResidences(opts: { commune?: string | null; city?: string; excludeId: string; limit?: number }): Promise<Property[]> {
  const limit = opts.limit ?? 4;
  const pick = (items: import("./types").Residence[]) => items.filter((r) => r.id !== opts.excludeId);
  let items = opts.commune ? pick((await listResidences({ q: opts.commune, perPage: limit + 1 })).items) : [];
  if (items.length < limit && opts.city) {
    const more = pick((await listResidences({ city: opts.city, perPage: limit + 4 })).items);
    items = [...items, ...more.filter((m) => !items.some((i) => i.id === m.id))];
  }
  return items.slice(0, limit).map(mapResidence);
}

/** Espaces de la même commune, hors espace courant. */
export async function similarEspaces(opts: { commune?: string | null; excludeId: string; limit?: number }): Promise<Property[]> {
  const limit = opts.limit ?? 4;
  const pick = (items: import("./types").Espace[]) => items.filter((e) => e.id !== opts.excludeId);
  let items = opts.commune ? pick((await listEspaces({ commune: opts.commune, perPage: limit + 1 })).items) : [];
  if (items.length < limit) {
    const more = pick((await listEspaces({ perPage: limit + 4 })).items);
    items = [...items, ...more.filter((m) => !items.some((i) => i.id === m.id))];
  }
  return items.slice(0, limit).map(mapEspace);
}

export async function reservableResidences(): Promise<Property[]> {
  return (await residencesPage({ perPage: 24 })).items;
}

export async function reservableEspaces(): Promise<Property[]> {
  return (await espacesPage({ perPage: 24 })).items;
}

export function mapListing(l: import("./types").ListingItem): Property {
  const kind = l.listingKind ?? "classic";
  const reservable = kind === "furnished" || kind === "event";
  return {
    id: `lst-${l.id}`,
    shareSlug: l.slug ?? null,
    // Clic sur une annonce sponsorisée : compté sur la fiche (?sp=).
    href: l.boostId ? `${listingPath(l)}?sp=${l.boostId}` : listingPath(l),
    title: l.title,
    zone: [l.quartier || l.commune, l.city].filter(Boolean).join(", ") || "Côte d'Ivoire",
    image: l.photos?.[0] ?? null,
    price: l.price,
    priceLabel: kind === "furnished" ? "/ nuit" : l.transaction === "rent" ? "/ mois" : "",
    transaction: kind === "event" ? "event" : kind === "furnished" ? "furnished" : l.transaction,
    reservable,
    meta: l.bedrooms
      ? `${l.bedrooms} ch.`
      : PROPERTY_TYPE_LABEL[l.propertyType] ?? l.propertyType,
    propertyType: l.propertyType,
    bedrooms: l.bedrooms,
    featured: !!l.featured,
    showcase: !!l.showcase,
    sponsored: !!l.sponsored,
    inspected: !!l.inspected,
    labels: l.labels ?? [],
    status: kind === "classic" && l.statusLabel ? { label: l.statusLabel.label, color: l.statusLabel.color } : null,
    lat: l.latitude ?? null,
    lng: l.longitude ?? null,
  };
}

/**
 * Annonces classiques paginées + filtrées côté serveur (à louer / à vendre / tout).
 * C'est le chemin principal du catalogue (des milliers de biens).
 */
export async function listListingsPage(opts: {
  transaction?: "rent" | "sale";
  q?: string;
  priceMin?: number;
  priceMax?: number;
  propertyType?: string;
  excludeTypes?: string;
  listingKind?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  bbox?: string;
  map?: boolean;
  featured?: boolean;
  agent?: string;
  bedrooms?: number;
  near?: NearQuery;
}): Promise<PagedProperties> {
  const { items, total, page, perPage, correctedQuery } = await listListings({
    bedrooms: opts.bedrooms,
    near: opts.near,
    sort: opts.sort,
    bbox: opts.bbox,
    map: opts.map,
    featured: opts.featured,
    agent: opts.agent,
    transaction: opts.transaction,
    q: opts.q,
    priceMin: opts.priceMin,
    priceMax: opts.priceMax,
    propertyType: opts.propertyType,
    excludeTypes: opts.excludeTypes,
    listingKind: opts.listingKind,
    page: opts.page ?? 1,
    perPage: opts.perPage ?? 24,
  });
  return { items: items.map(withDistance(mapListing)), total, page, perPage, correctedQuery };
}

/** Biens similaires : même ville + même type de transaction (hors bien courant). */
export async function similarListings(opts: {
  city: string;
  transaction: "rent" | "sale";
  excludeId: string; // id complet "lst-xxx" ou l'id brut
  limit?: number;
}): Promise<Property[]> {
  const { items } = await listListings({ transaction: opts.transaction, city: opts.city, perPage: Math.max(8, (opts.limit ?? 3) + 1) });
  const raw = opts.excludeId.replace(/^lst-/, "");
  return items
    .filter((l) => l.id !== raw)
    .slice(0, opts.limit ?? 3)
    .map(mapListing);
}

/** Annonces classiques (à louer / à vendre) via /marketplace/properties. */
async function generalListings(transaction?: "rent" | "sale"): Promise<Property[]> {
  const { items } = await listListings({ transaction, perPage: 24 });
  return items.map((l) => ({
    id: `lst-${l.id}`,
    href: listingPath(l),
    title: l.title,
    zone: [l.quartier || l.commune, l.city].filter(Boolean).join(", ") || "Côte d'Ivoire",
    image: l.photos?.[0] ?? null,
    price: l.price,
    priceLabel: l.transaction === "rent" ? "/ mois" : "",
    transaction: l.transaction,
    reservable: false,
    meta: l.bedrooms
      ? `${l.bedrooms} ch.`
      : PROPERTY_TYPE_LABEL[l.propertyType] ?? l.propertyType,
    propertyType: l.propertyType,
    bedrooms: l.bedrooms,
  }));
}

/**
 * Catalogue Moboo.ci complet : réservable (meublé/événementiel, via marketplace)
 * + annonces classiques (à louer / à vendre, via /properties). On ne récupère
 * que les sources utiles au filtre demandé.
 */
export async function listProperties(opts?: {
  transaction?: Transaction | "all";
  reservable?: boolean;
}): Promise<Property[]> {
  const t = opts?.transaction && opts.transaction !== "all" ? opts.transaction : undefined;
  const reservableOnly = !!opts?.reservable;

  const [res, esp, lst] = await Promise.all([
    !reservableOnly && (t === "rent" || t === "sale") ? Promise.resolve([]) :
      (!t || t === "furnished") ? reservableResidences() : Promise.resolve([]),
    !reservableOnly && (t === "rent" || t === "sale") ? Promise.resolve([]) :
      (!t || t === "event") ? reservableEspaces() : Promise.resolve([]),
    reservableOnly ? Promise.resolve([]) :
      (!t || t === "rent" || t === "sale")
        ? generalListings(t === "rent" || t === "sale" ? t : undefined)
        : Promise.resolve([]),
  ]);

  let all: Property[] = [...res, ...esp, ...lst];
  if (reservableOnly) all = all.filter((p) => p.reservable);
  if (t) all = all.filter((p) => p.transaction === t);
  return all;
}
