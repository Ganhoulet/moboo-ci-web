/** Formes renvoyées par le moteur NestJS (module marketplace). */

export interface Residence {
  id: string;
  name: string;
  description: string | null;
  city: string;
  commune: string | null;
  photos: string[];
  amenities: string[];
  minNightlyPrice: number | null;
  currency: string;
  apartmentsCount: number;
  /** Note moyenne (1 décimale) et nombre d'avis approuvés ; 0 et 0 sans avis. */
  rating?: number;
  reviewsCount?: number;
}

export interface Tarif {
  id?: string;
  nom?: string;
  prix?: number;
  type?: string; // soiree | journee | weekend | heure | forfait
  dureesIncluses?: number;
  prixHeureSup?: number;
  inclutSon?: boolean;
  inclutLumiere?: boolean;
  inclutNettoyage?: boolean;
  inclutSecurite?: boolean;
  inclutParking?: boolean;
}

export interface Espace {
  /** Note moyenne (1 décimale) et nombre d'avis approuvés ; 0 et 0 sans avis. */
  rating?: number;
  reviewsCount?: number;
  id: string;
  slug: string;
  nom: string;
  type: string;
  description: string | null;
  commune: string;
  quartier: string | null;
  capaciteMin: number;
  capaciteMax: number;
  photoPrincipaleUrl: string | null;
  videoUrl: string | null;
  tarifs: Tarif[];
}

export interface Paginated<T> {
  total: number;
  page: number;
  perPage: number;
  items: T[];
  /** Recherche corrigée (fautes de frappe) quand la recherche tapée ne donnait rien. */
  correctedQuery?: string;
}

/** Recherche par rayon : centre et rayon en km. */
export interface NearQuery { lat: number; lng: number; radius: number }

export interface Apartment {
  id: string;
  type: string;
  surface: number | null;
  floor?: number | null;
  nightlyPrice: number | string;
  weeklyPrice: number | string | null;
  /** Tarifs dégressifs (dès N nuits) réglés dans Moboo Resi. */
  pricingRules?: { minNights: number; nightlyPrice: number }[];
  /** Formules de l'hôte : journée, demi-journée… */
  tariffs?: unknown;
  monthlyPrice?: number | string | null;
  deposit?: number | string | null;
  photos: string[];
  amenities: string[];
  description: string | null;
  status: string;
  houseRules?: string | null;
  services?: string | null;
  virtualTourUrl?: string | null;
  maxGuests?: number | null;
  bedrooms?: number | null;
  beds?: number | null;
  bathrooms?: number | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  minNights?: number | null;
}

/** Hôte affiché sur les fiches réservables (jamais de coordonnées avant l'acompte). */
export interface Host {
  name: string;
  avatarUrl: string | null;
  listingsCount: number;
}

export interface ResidenceDetail extends Residence {
  apartments: Apartment[];
  quartier?: string | null;
  host?: Host;
  reference?: number | null;
  videoUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  updatedAt?: string;
}

export interface EspaceDetail extends Espace {
  photos: string[];
  reglesInternes: string | null;
  equipementsInclus: string[];
  host?: Host;
  superficie?: number | null;
  horaireOuverture?: string | null;
  horaireFermeture?: string | null;
  cautionMontant?: number | null;
  champs?: import("./champs-reservation").ChampsReservation | null;
  /** Coworking loué au poste : nombre de places (prix par personne). */
  postes?: number | null;
  acomptePourcentage?: number | null;
  delaiAnnulationHeures?: number | null;
  accepteReservationAuto?: boolean;
  reference?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  updatedAt?: string;
}

/** Annonce classique (à louer / à vendre) — feed public /marketplace/properties. */
export interface ListingItem {
  /** Copie d'une autre annonce du même annonceur (celle gardée dans les listes). */
  copyOf?: { id: string; title: string; transaction: "rent" | "sale"; listingKind?: string; quartier?: string | null; commune?: string | null; city: string } | null;
  /** Adresse de partage (/annonce/<slug>, comme WordPress). */
  slug?: string | null;
  /** Label « Bien vérifié Moboo » (visite de contrôle faite, encore valable). */
  inspected?: boolean;
  id: string;
  transaction: "rent" | "sale";
  propertyType: string;
  listingKind?: string; // classic | furnished | event
  /** Annonce d'espace : motifs et mots de la demande. */
  champs?: import("./champs-reservation").ChampsReservation | null;
  subType?: string | null;
  title: string;
  price: number;
  priceUnit: string | null;
  currency: string;
  city: string;
  commune: string | null;
  quartier: string | null;
  bedrooms: number | null;
  bathrooms?: number | null;
  surface: number | null;
  photos: string[];
  // détail uniquement :
  garage?: number | null;
  yearBuilt?: number | null;
  features?: string[];
  videoUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  description?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  units?: {
    title: string; price?: number | null; priceUnit?: string; bedrooms?: string; bathrooms?: string; beds?: string; baths?: string;
    size?: string; sizeUnit?: string; type?: string; availability?: string;
  }[];
  /** Champs complémentaires (formulaire « Ajouter un bien » de l'application). */
  details?: {
    pricePrefix?: string; pricePostfix?: string; secondaryPrice?: number;
    sizeUnit?: string; landArea?: number; landAreaUnit?: string; garageSize?: string;
    additional?: { title: string; value: string }[];
    virtualTour?: string;
    floorPlans?: { title: string; price: string; size: string; rooms: string; baths: string; image: string; description: string }[];
    postalCode?: string; disclaimer?: string; privateNote?: string;
    custom?: Record<string, string | number | boolean | string[]>;
  };
  reference?: number | null;
  views?: number;
  viewCounts?: { visitors: number; robots: number; before: number; all: number };
  createdAt?: string;
  updatedAt?: string;
  agent?: {
    name: string;
    kind: string; // agent | agency
    phone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    photoUrl?: string | null;
    position?: string | null;
    company?: string | null;
    serviceArea?: string | null;
    /** Page pro (« agent-123 » pour un agent repris de moboo.ci). */
    username?: string | null;
  } | null;
  /** Back-office : « en vedette » et étiquettes (nom + couleur). */
  featured?: boolean;
  /** Vitrine premium (espace annonceur). */
  showcase?: boolean;
  /** Annonce sponsorisée (boost par zone) et son boost. */
  sponsored?: boolean;
  boostId?: string;
  labels?: { slug: string; label: string; color: string | null }[];
  /** Statut affiché (back-office → Statuts) : à louer, à vendre, loué, vendu. */
  statusLabel?: { slug: string; label: string; color: string | null } | null;
  /** Annonceur (compte du site) : coordonnées publiques. */
  owner?: {
    name: string; kind: string; photoUrl: string | null; username: string | null;
    phone: string | null; whatsapp: string | null; email: string | null;
    verified?: boolean;
    businessVerified?: boolean;
  } | null;
}
