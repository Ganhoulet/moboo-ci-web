import Link from "next/link";
import type { Property } from "@/lib/property";
import { getSiteSettings } from "@/lib/settings";
import { MobileGallery, PhotoGrid, type BannerStyle } from "@/components/photo-grid";
import { DetailActions } from "@/components/detail-actions";
import { Breadcrumbs, PinIcon } from "@/components/detail";

export type HeroPerson = {
  /** « Hôte », « Agent », « Agence »… Affiché devant le nom seulement si `showRole`. */
  role: string;
  /** Fiche annonce : le nom seul, sans « Annonceur : » ni « Agence : » devant. */
  showRole?: boolean;
  name: string;
  /** Profil public de l'agent ou de l'agence sur Moboo.ci : le nom devient cliquable. */
  href?: string | null;
  /** Avis du profil : note moyenne et nombre d'avis, affichés sous le nom. */
  rating?: number | null;
  reviews?: number | null;
  photoUrl?: string | null;
  sub?: string | null;
  /** Compte vérifié (badge). */
  verified?: boolean;
  businessVerified?: boolean;
};

/**
 * En-tête des fiches, façon Airbnb :
 * - mobile : galerie plein écran à faire défiler (vidéo en premier), actions
 *   posées sur la photo, puis une fiche arrondie qui remonte sur l'image avec
 *   titre centré, lieu, résumé, prix et l'hôte / l'agent ;
 * - desktop : fil d'Ariane, titre + actions, grille de photos.
 */
export async function DetailHero({
  photos,
  videoUrl,
  backHref,
  breadcrumbs,
  badges,
  title,
  photoAlt,
  zone,
  rating,
  summary = [],
  price,
  meta,
  person,
  property,
  bannerStyle = "mosaic",
  printHref,
}: {
  /** Lien « Imprimer » (réglage Imprimer la propriété). */
  printHref?: string;
  /** Bannière (ordinateur) choisie dans le back-office. */
  bannerStyle?: BannerStyle;
  photos: string[];
  videoUrl?: string | null;
  backHref: string;
  breadcrumbs: { label: string; href?: string }[];
  badges?: React.ReactNode;
  title: string;
  /** Texte des photos pour Google Images et les lecteurs d'écran ; le titre par défaut. */
  photoAlt?: string;
  zone: string;
  /** Étoiles et nombre d'avis sous le titre (lien vers les avis). */
  rating?: React.ReactNode;
  summary?: (string | null | undefined | false)[];
  price?: React.ReactNode;
  meta?: React.ReactNode;
  person?: HeroPerson | null;
  property: Property;
}) {
  // Lecture des vidéos (back-office → Détails de la propriété) : automatique sans le son, ou au toucher.
  const autoplay = (await getSiteSettings()).listing.videoAutoplay !== "click";
  const facts = summary.filter(Boolean) as string[];

  return (
    // Mobile : pleine largeur, collé sous l'en-tête (annule le padding de la page).
    <div className="-mx-4 -mt-8 flex flex-col sm:-mx-6 lg:mx-0 lg:mt-0">
      <div className="hidden lg:order-1 lg:block">
        <Breadcrumbs items={breadcrumbs} />
      </div>

      {/* Galerie */}
      <div className="order-1 lg:order-3 lg:mt-6">
        <div className="lg:hidden">
          <MobileGallery photos={photos} videoUrl={videoUrl} alt={photoAlt ?? title} backHref={backHref} property={property} autoplay={autoplay} />
        </div>
        <div className="hidden lg:block">
          <PhotoGrid photos={photos} videoUrl={videoUrl} alt={photoAlt ?? title} variant={bannerStyle} autoplay={autoplay} />
        </div>
      </div>

      {/* Titre, lieu, résumé, prix — fiche arrondie qui chevauche la photo sur mobile */}
      <div className="relative z-10 order-2 -mt-6 rounded-t-3xl bg-slate-50 px-4 pt-6 sm:px-6 lg:mt-4 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0">
        {/* Desktop : titre + localisation seulement ; le résumé passe sous les
            photos (DetailIntro), l'hôte et le prix dans la colonne de droite. */}
        <div className="text-center lg:flex lg:items-end lg:justify-between lg:gap-6 lg:text-left">
          <div className="min-w-0">
            {badges ? <div className="flex flex-wrap items-center justify-center gap-2 lg:hidden">{badges}</div> : null}
            <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl lg:mt-3">{title}</h1>
            <p className="mt-2 flex items-center justify-center gap-1 text-slate-600 lg:justify-start">
              <span className="hidden lg:inline">{PinIcon}</span>
              {zone}
            </p>
            {rating ? <p className="mt-1.5 flex justify-center lg:justify-start">{rating}</p> : null}
            {facts.length ? (
              <p className="mt-1 text-sm text-slate-600 lg:hidden">{facts.join(" · ")}</p>
            ) : null}
            {price ? <div className="mt-2 lg:hidden">{price}</div> : null}
            {meta ? <div className="mt-1 lg:hidden">{meta}</div> : null}
          </div>
          <div className="hidden shrink-0 lg:block">
            <DetailActions property={property} printHref={printHref} />
          </div>
        </div>

        {person ? <PersonRow person={person} className="mt-5 border-y border-slate-200 py-4 lg:hidden" /> : null}
      </div>
    </div>
  );
}

/** Hôte / agent : photo (ou initiale) + nom (cliquable vers le profil) + avis + ligne secondaire. */
export function PersonRow({ person, className = "" }: { person: HeroPerson; className?: string }) {
  const badge = person.businessVerified
    ? <span className="ml-1.5 inline-flex rounded-full bg-violet-50 px-1.5 py-0.5 align-middle text-[10px] font-bold text-violet-800 ring-1 ring-violet-200">✓ Pro vérifié</span>
    : person.verified
      ? <span className="ml-1.5 inline-flex rounded-full bg-emerald-50 px-1.5 py-0.5 align-middle text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">✓ Identité vérifiée</span>
      : null;
  const label = person.showRole === false ? person.name : `${person.role} : ${person.name}`;
  const n = Number(person.reviews) || 0;
  const avatar = person.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={person.photoUrl} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-800 font-display text-lg font-bold text-white">
      {person.name.charAt(0).toUpperCase()}
    </span>
  );
  return (
    <div className={"flex items-center gap-3 " + className}>
      {person.href ? <Link href={person.href} aria-label={`Voir le profil de ${person.name}`} className="shrink-0">{avatar}</Link> : avatar}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">
          {person.href ? <Link href={person.href} className="hover:text-brand-800 hover:underline">{label}</Link> : label}{badge}
        </p>
        {person.href && person.reviews != null ? (
          <p className="truncate text-sm">
            <Link href={`${person.href}#avis`} className="text-ink hover:underline">
              {n > 0 && person.rating ? (
                <><span className="text-amber-500" aria-hidden="true">★</span> <span className="font-semibold">{Number(person.rating).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> <span className="text-muted">({n} avis)</span></>
              ) : n > 0 ? (
                <><span className="text-amber-500" aria-hidden="true">★</span> <span className="text-muted">{n} avis</span></>
              ) : <span className="text-muted">Pas encore d’avis</span>}
            </Link>
          </p>
        ) : null}
        {person.sub ? <p className="truncate text-sm text-muted">{person.sub}</p> : null}
      </div>
      {person.href ? (
        <Link href={person.href} className="hidden shrink-0 text-sm font-semibold text-brand-800 hover:underline sm:block lg:hidden 2xl:block" aria-hidden="true" tabIndex={-1}>Voir le profil ›</Link>
      ) : null}
    </div>
  );
}

/** Desktop : hôte / agent affiché juste au-dessus de la carte de réservation. */
export function AsidePerson({ person }: { person?: HeroPerson | null }) {
  if (!person) return null;
  return <PersonRow person={person} className="mb-4 hidden rounded-2xl border border-slate-200 bg-white px-4 py-3 lg:flex" />;
}

/**
 * Desktop : première phrase sous les photos (type · capacité · surface…),
 * façon « Logement entier : villa · 6 voyageurs » d'Airbnb, + réf. et date.
 */
export function DetailIntro({ summary = [], meta }: { summary?: (string | null | undefined | false)[]; meta?: React.ReactNode }) {
  const facts = summary.filter(Boolean) as string[];
  if (!facts.length && !meta) return null;
  return (
    <div className="hidden border-b border-slate-200 pb-6 lg:block">
      {facts.length ? <p className="font-display text-xl font-bold text-ink">{facts.join(" · ")}</p> : null}
      {meta ? <div className="mt-1">{meta}</div> : null}
    </div>
  );
}
