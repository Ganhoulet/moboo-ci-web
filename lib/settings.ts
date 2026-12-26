// Réglages du site définis dans le back-office (/admin). Lus côté serveur,
// mis en cache 60 s (étiquette « site-settings », vidée à chaque enregistrement).
import { API_URL } from "./api";
import { relayHeaders } from "./relay";
import type { TrackingSettings } from "./tracking-config";
import type { BookingLook } from "@/components/residence-booking";

export interface SiteSettings {
  /** Boutons Google Play / App Store de l'app Moboo.ci (Application mobile › Réglages › Boutiques). */
  mobile_app: { playStoreUrl: string; playStoreDirect: boolean; playTestGroupUrl?: string; playTestUrl?: string; appStoreUrl: string; appStoreSoon: boolean };
  general: {
    containerWidth: string; backToTop: boolean; favoritesLoginRequired: boolean;
    excerptEnabled: boolean; excerptWords: number; readMoreText: string;
    teamTitle: string; memberOfLabel: string; teamListings: boolean;
  };
  branding: {
    siteName: string; logoUrl: string; logoHeight: number; faviconUrl: string;
    footerTagline: string; seoTitle: string; seoDescription: string;
  };
  header: {
    headerStyle: "classic" | "dark" | "contacts" | "centered"; headerLayout: "container" | "full";
    navAlign: "left" | "center" | "right"; headerAddress: string; headerHours: string;
    showPublishButton: boolean; publishButtonText: string; showSignupButton: boolean;
    topBarEnabled: boolean; topBarText: string; topBarPhone: string; topBarWhatsapp: string; topBarEmail: string;
    facebookUrl: string; instagramUrl: string; tiktokUrl: string; linkedinUrl: string; youtubeUrl: string;
    mobileHeaderStyle: "classic" | "search" | "logo_search"; mobileHeaderColor: "brand" | "accent" | "dark" | "white";
    mobileSearchPlaceholder: string; mobileBottomBar: boolean; mobileBottomBarStyle: "labels" | "icons" | "publish" | "floating";
    mobileBottomBarColor: "brand" | "accent"; mobileBottomBarItems: string;
    mobileSearchReveal: "scroll" | "always"; mobileTextSize: "13" | "14" | "15" | "16" | "17"; mobileCardWidth: number;
    mobileHeaderZones: string[]; mobileHeaderElsewhere: "none" | "classic"; mobileBottomBarZones: string[];
  };
  auth: {
    loginPhone: boolean; loginPassword: boolean; loginGoogle: boolean; loginIntro: string;
    signupEnabled: boolean; signupAccountTypes: string[]; signupRoleSelect: boolean; profileRoleChange: boolean;
    twoFactorOffer: boolean; twoFactorAdminRequired: boolean; twoFactorTotp: boolean; twoFactorEmail: boolean; adminLoginLink: boolean;
    roleLabel_particulier: string; roleLabel_proprietaire: string; roleLabel_agent: string; roleLabel_entreprise: string; roleLabel_etablissement: string;
    firebasePhone: boolean; firebaseApiKey: string; firebaseAuthDomain: string; firebaseProjectId: string; firebaseAppId: string;
  };
  notifications: { inquirySuccessText: string; visitSuccessText: string; reservationSuccessText: string };
  listing: {
    bannerStyle: "mosaic" | "wide" | "split" | "collage";
    showVideo: boolean; showFeatures: boolean; showMap: boolean; showVisitForm: boolean;
    showContactForm: boolean; showSimilar: boolean; similarCount: number; contactNotice: string;
    /** Nombre de vues écrit sur la fiche : tout (robots compris), visiteurs seulement ou rien ; à partir d’un minimum. */
    viewsMode: "all" | "visitors" | "hidden"; minViews: number;
    videoAutoplay: "muted" | "click";
    waListing: string; waFurnished: string; waAgent: string; waAgency: string; waLinkBase: string;
    /** Barre de contact des fiches sur téléphone (builder du back-office). */
    cbButtons: string[]; cbButtonSize: "sm" | "md" | "lg";
    cbCallShape: "round" | "pill"; cbWhatsappShape: "round" | "pill"; cbMessageShape: "round" | "pill";
    cbCallColor: string; cbWhatsappColor: string; cbMessageColor: string;
    cbName: "full" | "first" | "hidden"; cbNameLines: "1" | "2"; cbNameMax: number;
    cbInfo: "role_profile" | "role" | "price" | "none"; cbPhoto: boolean; cbBackground: "white" | "soft" | "brand" | "dark"; cbLayout: "auto" | "one_row" | "two_rows";
    cbOrder: string; cbPersonSide: "left" | "right";
  };
  submit: { maxPhotos: number; submitIntro: string };
  tracking: TrackingSettings;
  bookingWidget: BookingLook;
  /** Formulaire de publication et onglets de l'espace membre (JSON, back-office → Formulaires). */
  forms: { listingForm: string; memberSpace: string };
  search: {
    perPage: number; headerSearch: "none" | "simple" | "filters"; headerSearchPages: "details" | "all";
    resultsView: "standard" | "halfmap"; resultsLayout: "grid" | "list"; resultsBar: "pills" | "classic";
    defaultOrder: "featured" | "newest" | "oldest" | "price_asc" | "price_desc"; mapAutoLoad: boolean; mapInitialCount: number;
  };
  maps: MapSettings;
  print: {
    enabled: boolean; logoUrl: string; showAgent: boolean; showDescription: boolean;
    showDetails: boolean; showFeatures: boolean; showGallery: boolean; showQr: boolean; footerText: string;
  };
  reviews: { enabled: boolean; onListings: boolean; onPros: boolean; moderation: boolean; intro: string };
  /** Espace annonceur (tarifs : /site/ads/pricing). */
  ads: { enabled: boolean };
  packages: {
    enabled: boolean; submissionMode: "free" | "membership" | "per_listing"; freeListings: number; listingPrice: number;
    featuredPrice: number; featuredTax: number; expireDays: number; autoDeleteExpired: boolean; restoreQuotaOnDelete: boolean; termsUrl: string;
    pageTitle: string; pageIntro: string;
    companyName: string; companyAddress: string; companyTaxId: string; invoiceNote: string;
  };
  verification: {
    enabled: boolean; types: string[]; requiredForListings: boolean; docTypes: string; intro: string;
    requireSelfie: boolean; requireDocNumber: boolean; businessTypes: string[]; businessDocTypes: string; expiryReminderDays: number;
    deadlineDays: number; deadlineFrom: string; deadlineAction: "block_publish" | "remind";
  };
  moderation: { reportsEnabled: boolean };
  disputes: { enabled: boolean; windowDays: number; hostReplyHours: number; guestCancel: boolean; intro: string; freeCancelDays: number; noShowRefundPercent: number; arrivalReplyHours: number; payFullOnline: boolean; payFullOnlineLabel: string };
  legal: {
    companyName: string; companyAddress: string; contactEmail: string; contactPhone: string;
    /** Support client (/aide, pied de page) : voir lib/support.ts. */
    supportEmail: string;
    privacyUpdated: string; privacyHtml: string; termsUpdated: string; termsHtml: string; deletionGraceDays: number; deletionIntro: string;
  };
}

export interface MapSettings {
  provider: "osm" | "mapbox" | "google"; googleApiKey: string; mapboxToken: string;
  mapType: "roadmap" | "satellite" | "hybrid" | "terrain"; markerType: "price" | "pin" | "dot";
  defaultZoom: number; maxZoom: number; fallbackLat: string; fallbackLng: string; limitCountry: boolean; country: string;
}

/** Valeurs de secours (API injoignable) — les mêmes que le schéma de l'API. */
export const DEFAULT_SETTINGS: SiteSettings = {
  mobile_app: { playStoreUrl: "", playStoreDirect: false, appStoreUrl: "", appStoreSoon: true },
  bookingWidget: {
    template: "classic", buttonText: "Réserver", buttonColor: "#ea580c", note: "Aucun paiement avant la confirmation de l’hôte",
    arrivalLabel: "Arrivée", departureLabel: "Départ", guestsLabel: "Voyageurs", stayFlow: "page", eventFlow: "page",
  },
  tracking: {
    enabled: true, ga4Id: "", metaPixelId: "", tiktokPixelId: "",
    consentText: "Avec votre accord, nous utilisons des cookies de Google, Facebook et TikTok pour mesurer l’audience et mieux cibler nos publicités.",
  },
  general: { containerWidth: "1270", backToTop: true, favoritesLoginRequired: false, excerptEnabled: true, excerptWords: 75, readMoreText: "Lire la suite", teamTitle: "L’équipe", memberOfLabel: "Membre de", teamListings: true },
  branding: {
    siteName: "Moboo.ci", logoUrl: "", logoHeight: 32, faviconUrl: "",
    footerTagline: "Louer, acheter, réserver — l’immobilier en Côte d’Ivoire.",
    seoTitle: "Location, vente, meublés à Abidjan et en Côte d’Ivoire | Moboo.ci",
    seoDescription: "Appartements, maisons, villas et studios à louer ou à vendre, meublés et terrains à Abidjan et en Côte d’Ivoire. Contact direct avec agences et propriétaires.",
  },
  header: {
    headerStyle: "classic", headerLayout: "container", navAlign: "center", headerAddress: "", headerHours: "",
    showPublishButton: true, publishButtonText: "Publier", showSignupButton: true,
    topBarEnabled: false, topBarText: "", topBarPhone: "", topBarWhatsapp: "", topBarEmail: "",
    facebookUrl: "", instagramUrl: "", tiktokUrl: "", linkedinUrl: "", youtubeUrl: "",
    mobileHeaderStyle: "search", mobileHeaderColor: "brand", mobileSearchPlaceholder: "Commune, quartier, ville…",
    mobileBottomBar: true, mobileBottomBarStyle: "labels", mobileBottomBarColor: "brand",
    mobileSearchReveal: "scroll", mobileTextSize: "15", mobileCardWidth: 70,
    mobileHeaderZones: ["home", "results", "pros", "account", "publish", "content"], mobileHeaderElsewhere: "none",
    mobileBottomBarZones: ["home", "results", "pros", "account", "content"],
    mobileBottomBarItems: "Accueil | / | accueil\nRecherche | /annonces | recherche\nPublier | /publier | publier\nFavoris | /favoris | favoris\nCompte | /compte | compte",
  },
  auth: {
    loginPhone: true, loginPassword: true, loginGoogle: true,
    firebasePhone: false, firebaseApiKey: "", firebaseAuthDomain: "", firebaseProjectId: "", firebaseAppId: "",
    loginIntro: "Au choix : votre numéro de téléphone, votre identifiant ou votre compte Google. Retrouvez vos favoris, vos annonces, vos messages et vos alertes.",
    signupEnabled: true, signupAccountTypes: ["particulier", "proprietaire", "agent", "entreprise", "etablissement"],
    signupRoleSelect: true, profileRoleChange: false,
    twoFactorOffer: true, twoFactorAdminRequired: true, twoFactorTotp: true, twoFactorEmail: true, adminLoginLink: true,
    roleLabel_particulier: "Particulier", roleLabel_proprietaire: "Propriétaire", roleLabel_agent: "Agent immobilier",
    roleLabel_entreprise: "Agence / promoteur", roleLabel_etablissement: "Résidences / espaces",
  },
  notifications: {
    inquirySuccessText: "Demande envoyée ! L’annonceur vous recontactera bientôt.",
    visitSuccessText: "Demande de visite envoyée ! L’annonceur vous recontactera pour confirmer.",
    reservationSuccessText: "Demande de réservation envoyée ! L’annonceur confirme la disponibilité et vous recontacte.",
  },
  listing: {
    bannerStyle: "mosaic",
    showVideo: true, showFeatures: true, showMap: true, showVisitForm: true, showContactForm: true,
    showSimilar: true, similarCount: 4, viewsMode: "all", minViews: 50, videoAutoplay: "muted",
    waListing: "Bonjour, je suis intéressé(e) par [{titre}] {lien}",
    waFurnished: "Bonjour, je souhaite réserver [{titre}]. Est-il disponible ? {lien}",
    waAgent: "Bonjour {prenom}, je vous ai trouvé sur Moboo.ci et j’aimerais échanger avec vous au sujet d’un bien : {lien}",
    waAgency: "Bonjour {nom}, j’ai découvert votre agence sur Moboo.ci et je cherche un bien. Pouvez-vous m’aider ? {lien}",
    waLinkBase: "",
    cbButtons: ["call", "whatsapp"], cbButtonSize: "md", cbCallShape: "round", cbWhatsappShape: "pill", cbMessageShape: "round",
    cbCallColor: "outline", cbWhatsappColor: "green", cbMessageColor: "brand",
    cbName: "full", cbNameLines: "2", cbNameMax: 32, cbInfo: "role_profile", cbPhoto: true, cbBackground: "white", cbLayout: "auto", cbOrder: "call,message,whatsapp", cbPersonSide: "left",
    contactNotice: "Mise en relation directe avec l’annonceur — Moboo ne prend pas de commission sur les ventes et locations classiques.",
  },
  forms: { listingForm: "", memberSpace: "" },
  submit: { maxPhotos: 12, submitIntro: "Publiez votre bien en quelques minutes : les intéressés vous contactent directement, sans commission." },
  search: {
    perPage: 24, headerSearch: "none", headerSearchPages: "details",
    resultsView: "standard", resultsLayout: "grid", resultsBar: "pills", defaultOrder: "featured", mapAutoLoad: true, mapInitialCount: 100,
  },
  maps: {
    provider: "osm", googleApiKey: "", mapboxToken: "", mapType: "roadmap", markerType: "price",
    defaultZoom: 12, maxZoom: 18, fallbackLat: "5.3600", fallbackLng: "-4.0083", limitCountry: true, country: "ci",
  },
  print: {
    enabled: true, logoUrl: "", showAgent: true, showDescription: true, showDetails: true, showFeatures: true,
    showGallery: false, showQr: true, footerText: "Fiche imprimée depuis Moboo.ci — l’immobilier en Côte d’Ivoire.",
  },
  reviews: { enabled: true, onListings: true, onPros: true, moderation: true, intro: "Partagez votre expérience : votre avis aide les autres visiteurs." },
  ads: { enabled: true },
  packages: {
    enabled: true, submissionMode: "free", freeListings: 3, listingPrice: 2000, featuredPrice: 0, featuredTax: 0, expireDays: 0,
    autoDeleteExpired: false, restoreQuotaOnDelete: true, termsUrl: "", pageTitle: "Choisissez votre forfait",
    pageIntro: "Publiez plus d’annonces et mettez vos biens en vedette. Paiement par Wave, Orange Money, MTN, Moov ou carte.",
    companyName: "Moboo.ci", companyAddress: "Abidjan, Côte d’Ivoire", companyTaxId: "", invoiceNote: "Merci pour votre confiance.",
  },
  verification: {
    enabled: false, types: ["agent", "entreprise"], requiredForListings: false,
    docTypes: "Carte nationale d’identité, Passeport, Permis de conduire, Carte consulaire, Carte de résident",
    requireSelfie: true, requireDocNumber: true, businessTypes: ["agent", "entreprise"], expiryReminderDays: 30,
    deadlineDays: 45, deadlineFrom: "2026-10-29", deadlineAction: "block_publish",
    businessDocTypes: "Registre du commerce (RCCM), Agrément d’agent immobilier, Carte professionnelle, Déclaration fiscale d’existence (DFE)",
    intro: "Faites vérifier votre compte : les visiteurs font davantage confiance aux professionnels vérifiés. Vos documents ne sont jamais publiés.",
  },
  moderation: { reportsEnabled: true },
  disputes: {
    enabled: true, windowDays: 14, hostReplyHours: 48, guestCancel: true, freeCancelDays: 7, noShowRefundPercent: 0, arrivalReplyHours: 48,
    // « Tout payer en ligne » : éteint tant que l'équipe ne l'active pas dans le back-office.
    payFullOnline: false, payFullOnlineLabel: "",
    intro: "Décrivez précisément le problème et joignez des photos : l’équipe Moboo contacte l’hôte et vous répond sous 48 h ouvrées. Pendant l’examen, l’acompte versé n’est pas reversé à l’hôte.",
  },
  legal: {
    companyName: "Moboo", companyAddress: "Abidjan, Côte d’Ivoire", contactEmail: "contact@moboo.ci", contactPhone: "07 89 31 13 23", supportEmail: "service@moboo.ci",
    privacyUpdated: "3 octobre 2026", privacyHtml: "", termsUpdated: "19 décembre 2026", termsHtml: "", deletionGraceDays: 30,
    deletionIntro: "Vous pouvez demander la suppression de votre compte Moboo.ci (site et application) et des données qui y sont liées, à tout moment, sans avoir à installer l’application.",
  },
};

/** Nom d'un rôle (type de compte), renommable dans le back-office. */
export const roleName = (s: SiteSettings, type?: string | null) =>
  (s.auth as unknown as Record<string, string>)[`roleLabel_${type || "particulier"}`] || type || "";

export const SETTINGS_TAG = "site-settings";

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_URL}/site/settings`, {
      next: { revalidate: 60, tags: [SETTINGS_TAG] },
      headers: { Accept: "application/json", ...relayHeaders(false) },
    });
    if (!res.ok) return DEFAULT_SETTINGS;
    const data = (await res.json()) as Partial<SiteSettings>;
    const out = { ...DEFAULT_SETTINGS } as any;
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]) out[k] = { ...DEFAULT_SETTINGS[k], ...(data[k] ?? {}) };
    return out as SiteSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Tous les noms de rôles (pour accountLabel). */
export const roleNames = (s: SiteSettings): Record<string, string> =>
  Object.fromEntries(["particulier", "proprietaire", "agent", "entreprise", "etablissement"].map((k) => [k, roleName(s, k)]));
