import type {
  Espace,
  EspaceDetail,
  ListingItem,
  Paginated,
  Residence,
  ResidenceDetail,
} from "./types";

/**
 * Client du moteur NestJS (module `marketplace`, endpoints publics).
 * Base configurable via NEXT_PUBLIC_API_URL (inclut /api/v1).
 */
import { relayHeaders } from "./relay";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://resi.moboo.ci/api/v1";

async function apiGet<T>(path: string, revalidate = 60): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    next: { revalidate },
    headers: { Accept: "application/json", ...relayHeaders(false) },
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return (await res.json()) as T;
}

/** Formulaire « Publier une annonce » de l'application (Builder) : null si indisponible. */
export async function getAppListingForm(): Promise<import("./listing-form").AppListingForm | null> {
  try { return await apiGet("/mobile/add-property-form", 60); } catch { return null; }
}

/** Formulaire du site = celui de l'application, complété par le back-office (Formulaires). */
export async function siteListingForm(raw: unknown) {
  const { applyAppForm, parseListingForm } = await import("./listing-form");
  return applyAppForm(parseListingForm(raw), await getAppListingForm());
}

/** Résidences meublées publiées sur la marketplace. Ne casse jamais le rendu. */
export async function listResidences(params?: {
  city?: string;
  q?: string;
  page?: number;
  perPage?: number;
  /** Disponibilité : dates AAAA-MM-JJ, voyageurs, prix max par nuit. */
  checkIn?: string; checkOut?: string; guests?: number; priceMax?: number;
  near?: import("./types").NearQuery;
}): Promise<Paginated<Residence>> {
  const q = new URLSearchParams();
  if (params?.checkIn && params?.checkOut) { q.set("checkIn", params.checkIn); q.set("checkOut", params.checkOut); }
  if (params?.guests) q.set("guests", String(params.guests));
  if (params?.priceMax) q.set("priceMax", String(params.priceMax));
  if (params?.near) { q.set("lat", String(params.near.lat)); q.set("lng", String(params.near.lng)); q.set("radius", String(params.near.radius)); }
  if (params?.city) q.set("city", params.city);
  if (params?.q) q.set("q", params.q);
  if (params?.page) q.set("page", String(params.page));
  q.set("perPage", String(params?.perPage ?? 24));
  try {
    return await apiGet<Paginated<Residence>>(`/marketplace/residences?${q}`);
  } catch {
    return { total: 0, page: 1, perPage: 0, items: [] };
  }
}

/** Espaces événementiels publiés sur la marketplace. */
export async function listEspaces(params?: {
  commune?: string;
  type?: string;
  q?: string;
  page?: number;
  perPage?: number;
  /** Disponibilité : date AAAA-MM-JJ + nombre de jours, invités, prix max par jour. */
  date?: string; days?: number; guests?: number; priceMax?: number;
  near?: import("./types").NearQuery;
}): Promise<Paginated<Espace>> {
  const q = new URLSearchParams();
  if (params?.date) { q.set("date", params.date); q.set("days", String(params.days ?? 1)); }
  if (params?.guests) q.set("guests", String(params.guests));
  if (params?.priceMax) q.set("priceMax", String(params.priceMax));
  if (params?.near) { q.set("lat", String(params.near.lat)); q.set("lng", String(params.near.lng)); q.set("radius", String(params.near.radius)); }
  if (params?.commune) q.set("commune", params.commune);
  if (params?.type) q.set("type", params.type);
  if (params?.q) q.set("q", params.q);
  if (params?.page) q.set("page", String(params.page));
  q.set("perPage", String(params?.perPage ?? 24));
  try {
    return await apiGet<Paginated<Espace>>(`/marketplace/espaces?${q}`);
  } catch {
    return { total: 0, page: 1, perPage: 0, items: [] };
  }
}

/** Annonces classiques à louer / à vendre (filtres + pagination serveur). */
export async function listListings(params?: {
  transaction?: "rent" | "sale";
  city?: string;
  q?: string;
  priceMin?: number;
  priceMax?: number;
  propertyType?: string;
  listingKind?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  bbox?: string;
  map?: boolean;
  featured?: boolean;
  /** Agence / agent de la reprise (mobooId). */
  agent?: string;
  /** Chambres : nombre exact (4 = 4 et plus). */
  bedrooms?: number;
  /** Types de bien à écarter, séparés par des virgules. */
  excludeTypes?: string;
  near?: import("./types").NearQuery;
}): Promise<Paginated<ListingItem>> {
  const q = new URLSearchParams();
  if (params?.near) { q.set("lat", String(params.near.lat)); q.set("lng", String(params.near.lng)); q.set("radius", String(params.near.radius)); }
  if (params?.sort) q.set("sort", params.sort);
  if (params?.bbox) q.set("bbox", params.bbox);
  if (params?.map) q.set("map", "1");
  if (params?.featured) q.set("featured", "1");
  if (params?.agent) q.set("agent", params.agent);
  if (params?.transaction) q.set("transaction", params.transaction);
  if (params?.city) q.set("city", params.city);
  if (params?.q) q.set("q", params.q);
  if (params?.priceMin) q.set("priceMin", String(params.priceMin));
  if (params?.priceMax) q.set("priceMax", String(params.priceMax));
  if (params?.propertyType) q.set("propertyType", params.propertyType);
  if (params?.excludeTypes) q.set("excludeTypes", params.excludeTypes);
  if (params?.bedrooms) q.set("bedrooms", String(params.bedrooms));
  if (params?.listingKind) q.set("listingKind", params.listingKind);
  if (params?.page) q.set("page", String(params.page));
  q.set("perPage", String(params?.perPage ?? 24));
  try {
    return await apiGet<Paginated<ListingItem>>(`/marketplace/properties?${q}`, 30);
  } catch {
    return { total: 0, page: 1, perPage: 0, items: [] };
  }
}

/** Détail d'une annonce. null si introuvable. */
export async function getListing(id: string): Promise<ListingItem | null> {
  try {
    return await apiGet<ListingItem>(`/marketplace/properties/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

/** Annonces proches d'une autre, de la plus proche à la moins proche. */
export async function getSimilarListings(id: string, limit = 4): Promise<ListingItem[]> {
  try { return (await apiGet<{ items: ListingItem[] }>(`/marketplace/properties/${encodeURIComponent(id)}/similar?limit=${limit}`, 300)).items; } catch { return []; }
}

/** Annonce louée, vendue ou retirée (null : jamais publiée, refusée ou inconnue). */
export async function getClosedListing(id: string): Promise<import("./closed-listing").ClosedListing | null> {
  try { return await apiGet(`/marketplace/properties/${encodeURIComponent(id)}/closed`); } catch { return null; }
}

export interface ProProfile {
  username: string;
  name: string;
  firstName: string | null;
  accountType: string;
  accountSubtype: string | null;
  commune: string | null;
  city: string | null;
  avatarUrl: string | null;
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
  linkedin: string | null;
  memberSince: string;
  verified?: boolean;
  businessVerified?: boolean;
  /** Zones d'intervention (communes / quartiers). */
  serviceAreas?: string[];
  /** Agent / agence repris de moboo.ci (« agent-123 »), et son compte du site s'il en a créé un. */
  legacy?: boolean;
  canonical?: string | null;
  position?: string | null;
  company?: string | null;
  listings: ListingItem[];
  /** Page façon Zillow (comptes du site). */
  profile?: ProPageProfile;
  agency?: { username: string | null; name: string; avatarUrl: string | null; verified: boolean; role?: string } | null;
  stats?: { closedTotal: number; closedLast12: number; sold: number; rented: number; activeSale: number; activeRent: number; priceMin: number | null; priceMax: number | null; avgSale: number | null };
  closed?: ProClosedDeal[];
  team?: { username: string | null; name: string; avatarUrl: string | null; verified: boolean; title: string; phone?: string | null }[];
}

export interface ProMedia { id: string; type: "photo" | "video"; provider: "upload" | "youtube" | "vimeo" | "tiktok"; url: string; thumb: string; caption: string; link?: string }

export interface ProPageProfile {
  title: string; licenseNumber: string; experienceSince: number | null; experienceYears?: number | null;
  languages: string[]; specialties: string[];
  tagline: string; coverUrl: string; officeAddress: string; media: ProMedia[];
}

export interface ProClosedDeal {
  id: string; title: string; price: number; transaction: string; status: string; propertyType: string;
  place: string; photo: string | null; photos?: string[]; date: string; bedrooms: number | null; surface: number | null; shared?: boolean; confirmed?: boolean;
}

/** Page publique d'un pro (agent, agence, propriétaire). null si introuvable. */
export async function getPro(username: string): Promise<ProProfile | null> {
  try {
    return await apiGet<ProProfile>(`/marketplace/pros/${encodeURIComponent(username)}`, 60);
  } catch {
    return null;
  }
}

/** Détail d'une résidence (avec ses appartements). null si introuvable. */
export async function getResidence(id: string): Promise<ResidenceDetail | null> {
  try {
    return await apiGet<ResidenceDetail>(`/marketplace/residences/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

/** Détail d'un espace événementiel. null si introuvable. */
export async function getEspace(idOrSlug: string): Promise<EspaceDetail | null> {
  try {
    return await apiGet<EspaceDetail>(`/marketplace/espaces/${encodeURIComponent(idOrSlug)}`);
  } catch {
    return null;
  }
}

// ─── Auth consommateur (OTP) ──────────────────────────────────────────────
export interface SiteAccount {
  id: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  locale: string;
  createdAt: string;
  // Type de compte (inscription par étapes) — cf. lib/accounts.ts
  accountType?: string;
  accountSubtype?: string | null;
  accountRole?: string | null;
  username?: string | null;
  companyName?: string | null;
  city?: string | null;
  commune?: string | null;
  onboarded?: boolean;
  avatarUrl?: string | null;
  bio?: string | null;
  whatsapp?: string | null;
  website?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  linkedin?: string | null;
  /** Zones d'intervention (agents et agences). */
  serviceAreas?: string[];
  // Connexion au choix
  hasPassword?: boolean;
  googleLinked?: boolean;
  isAdmin?: boolean;       // accès au back-office (/admin)
  verified?: boolean;      // compte vérifié (badge)
  businessVerified?: boolean;
  adminRole?: { key: string; name: string } | null; // rôle du back-office
  permissions?: string[];  // permissions du rôle (menu du back-office)
  team?: { jobTitle: string | null; prefs: { theme: string; menu: string; text: string }; since: string }; // Mon profil (back-office)
}

/** Profil saisi pendant l'inscription (envoyé à la vérification du code). */
export interface SignupProfile {
  accountType?: string;
  accountSubtype?: string;
  accountRole?: string;
  username?: string;
  email?: string;
  companyName?: string;
  city?: string;
  commune?: string;
  firstName?: string;
  lastName?: string;
}

export interface SiteTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  isNew?: boolean;
  account?: SiteAccount;
}

export async function apiPost<T>(path: string, body: unknown, token?: string): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...relayHeaders(true),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** `extra` : en attendant les SMS, un nouveau numéro reçoit son code par e-mail (Gmail de Google, ou adresse saisie). */
export function siteRequestOtp(phone: string, deviceId?: string, channel?: "auto" | "email" | "sms" | "whatsapp", extra: { email?: string; googleTicket?: string } = {}) {
  return apiPost<{ sent: boolean; channel: "whatsapp" | "sms" | "email" | "none"; emailHint?: string | null; expiresIn: number; retryIn?: number; devCode?: string }>(
    "/site/auth/request-otp",
    { phone, deviceId, ...(channel && channel !== "auto" ? { channel } : {}), ...(extra.email ? { email: extra.email } : {}), ...(extra.googleTicket ? { googleTicket: extra.googleTicket } : {}) },
  );
}

export type OtpChannel = "whatsapp" | "sms" | "other";
/** Canal par lequel un code partirait maintenant (texte du bouton). */
export async function siteOtpChannel(): Promise<OtpChannel> {
  try {
    const { channel } = await apiGet<{ channel?: OtpChannel }>("/site/auth/otp-channel", 60);
    return channel === "whatsapp" || channel === "sms" ? channel : "other";
  } catch { return "other"; }
}

export function siteVerifyOtp(input: {
  phone: string;
  code?: string;
  /** Connexion par SMS Firebase : jeton d'identité à la place du code. */
  firebaseIdToken?: string;
  deviceId?: string;
  googleTicket?: string;
} & SignupProfile) {
  return apiPost<SiteTokens>("/site/auth/verify-otp", input);
}

/**
 * Connexion par identifiant (nom d'utilisateur, e-mail ou numéro) + mot de
 * passe. kind « agent » : identifiants moboo.ci d'un agent de la reprise WP.
 */
export function sitePasswordLogin(identifier: string, password: string) {
  return apiPost<any>("/site/auth/login", { identifier, password });
}

/** « Continuer avec Google » : connexion, ou numéro à confirmer une fois (need_phone). */
export function siteGoogleLogin(credential: string) {
  return apiPost<any>("/site/auth/google", { credential });
}

/** Inscription : nom d'utilisateur / e-mail disponibles ? numéro déjà inscrit ? */
export function siteCheckSignup(input: { username?: string; email?: string; phone?: string }) {
  return apiPost<{ usernameAvailable: boolean; emailAvailable: boolean; phoneRegistered: boolean; phoneOnboarded: boolean }>(
    "/site/auth/check-signup",
    input,
  );
}

export function siteLogout(refreshToken?: string) {
  return apiPost("/site/auth/logout", { refreshToken });
}

/** Type de personne (formulaire de contact du site et de l'application Moboo.ci). */
export const USER_TYPES: [string, string][] = [["buyer", "Acheteur"], ["tenant", "Locataire"], ["seller", "Vendeur / propriétaire"], ["agent", "Agent immobilier"], ["other", "Autre"]];

/** Demande de contact ou de visite sur une annonce. */
export function submitInquiry(input: {
  listingId?: string;
  /** Lien d'un confrère (collaboration) : la demande lui arrive, copie au proposant. */
  ref?: string;
  /** Demande adressée à un pro depuis sa page (identifiant public). */
  toUsername?: string;
  name: string;
  phone: string;
  email?: string;
  message?: string;
  kind?: "contact" | "visit" | "reservation";
  preferredDate?: string;
  /** Vous êtes : acheteur, locataire, vendeur / propriétaire, agent, autre (même liste que l'application). */
  userType?: string;
}, token?: string | null) {
  // Connecté : la demande ouvre un fil dans « Messages » rattaché au compte.
  return apiPost<{ id: string; ok: boolean; conversationId?: string | null }>("/marketplace/inquiries", input, token ?? undefined);
}

/** Profil du compte connecté (Authorization: Bearer). */
export async function siteGetMe(token: string): Promise<SiteAccount | null> {
  try {
    const res = await fetch(`${API_URL}/site/auth/me`, {
      headers: { Accept: "application/json", ...relayHeaders(true), Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as SiteAccount;
  } catch {
    return null;
  }
}

export interface OccupiedRange { from: string; to: string }

/** Dates déjà réservées d'un logement (pour le calendrier). Ne casse jamais le rendu. */
export async function getApartmentOccupied(apartmentId: string): Promise<OccupiedRange[]> {
  try {
    const r = await apiGet<{ ranges: OccupiedRange[] }>(`/marketplace/apartments/${encodeURIComponent(apartmentId)}/occupied`, 30);
    return r.ranges ?? [];
  } catch {
    return [];
  }
}

/** Dates déjà réservées d'un espace événementiel. */
export async function getEspaceOccupied(espaceId: string): Promise<OccupiedRange[]> {
  try {
    const r = await apiGet<{ ranges: OccupiedRange[] }>(`/marketplace/espaces/${encodeURIComponent(espaceId)}/occupied`, 30);
    return r.ranges ?? [];
  } catch {
    return [];
  }
}

/** Conditions des espaces réservés en ligne (réglées au back-office) : acompte, solde, barème d'annulation. */
export type EspaceConditions = {
  depositPercent: number; soldeDaysBefore: number; optionHours: number;
  freeCancelDays: number; halfCancelDays: number; halfCancelPercent: number;
  /** DIRECT = reste payé au propriétaire après la visite ; MOBOO = tout payé en ligne. */
  mode: "DIRECT" | "MOBOO"; canChooseMoboo: boolean;
  /** Lieux de travail : barèmes propres à l'heure ou au poste, et au mois. */
  courte: { payHours: number; freeCancelHours: number };
  mois: { freeCancelDays: number; halfCancelPercent: number };
  /** Petites réservations : payer le propriétaire à l'arrivée, s'il l'accepte. */
  main?: { actif: boolean; plafond: number };
};
export const ESPACE_CONDITIONS_DEFAUT: EspaceConditions = {
  depositPercent: 30, soldeDaysBefore: 7, optionHours: 48, freeCancelDays: 30, halfCancelDays: 7, halfCancelPercent: 50,
  mode: "DIRECT", canChooseMoboo: true,
  courte: { payHours: 2, freeCancelHours: 24 }, mois: { freeCancelDays: 7, halfCancelPercent: 50 },
};
/** Conditions générales, ou celles d'une salle (acompte et mode de paiement propres). */
export async function getEspaceConditions(espace?: string): Promise<EspaceConditions> {
  try {
    const q = espace ? `?espace=${encodeURIComponent(espace)}` : "";
    return { ...ESPACE_CONDITIONS_DEFAUT, ...(await apiGet<Partial<EspaceConditions>>(`/marketplace/espaces-conditions${q}`, 300)) };
  } catch {
    return ESPACE_CONDITIONS_DEFAUT;
  }
}

/** Formate un montant en FCFA (XOF), sans décimales. Accepte number | string. */
export function formatXOF(n: number | string | null | undefined): string {
  const v = typeof n === "string" ? Number(n) : n;
  if (v == null || Number.isNaN(v)) return "—";
  return new Intl.NumberFormat("fr-FR").format(Math.round(v)) + " FCFA";
}

/** Contact du confrère quand la fiche est ouverte par son lien de collaboration (?ref=), sinon null. */
export interface CoContact { name: string; phone: string | null; whatsapp: string | null; photo: string | null; username: string | null; accountType: string }
export async function getCoContact(listingId: string, ref: string | undefined): Promise<CoContact | null> {
  if (!ref || !/^[a-z2-9]{6,12}$/.test(ref)) return null;
  try {
    const r = await fetch(`${API_URL}/site/co/ref-view`, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ listingId, ref }) });
    return r.ok ? ((await r.json()) as { contact: CoContact | null }).contact : null;
  } catch {
    return null;
  }
}
