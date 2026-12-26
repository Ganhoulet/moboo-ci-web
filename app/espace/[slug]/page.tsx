import { sharePhoto } from "@/lib/share-image";
import { LiveSignals } from "@/components/deferred-blocks";
import { SITE_URL, videoLd } from "@/lib/structured-data";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatXOF, getEspace, getEspaceConditions, getEspaceOccupied } from "@/lib/api";
import { getStayReviews } from "@/lib/stay-reviews";
import { CardRating } from "@/components/card-rating";
import { StayReviewsSection } from "@/components/stay-reviews/section";
import { mapEspace, similarEspaces } from "@/lib/property";
import type { Tarif } from "@/lib/types";
import { EspaceBooking } from "@/components/espace-booking";
import { VisitRequest } from "@/components/visit-request";
import { LocationMap } from "@/components/location-map";
import { PropertyCard } from "@/components/property-card";
import { MobileBookBar } from "@/components/mobile-book-bar";
import { ReadMore } from "@/components/detail-actions";
import { AsidePerson, DetailHero, DetailIntro, type HeroPerson } from "@/components/detail-hero";
import {
  BookingSteps, DetailMeta, FeatureList, HostCard, Icons, JsonLd,
  KeyFacts, Section, displayName, type Fact,
} from "@/components/detail";
import { getSiteSettings } from "@/lib/settings";
import { photoUrl } from "@/lib/img";
import { venueSeoTitle } from "@/lib/listing-seo-title";
import { ESPACE_TYPE_LABEL, fromTarif, isWorkspace, uniteTarif } from "@/lib/espace-types";
import { regleAnnulation } from "@/lib/espace-durees";
import { canonicalVideoUrl } from "@/lib/video-resolve";

export const revalidate = 60;

const TARIF_TYPE: Record<string, string> = {
  matinee: "Matinée",
  apres_midi: "Après-midi",
  soiree: "Soirée",
  journee: "Journée",
  weekend: "Week-end",
  heure: "À l'heure",
  mois: "Au mois",
  forfait: "Forfait",
};

const INCLUS: [keyof Tarif, string][] = [
  ["inclutSon", "Sonorisation"],
  ["inclutLumiere", "Éclairage"],
  ["inclutNettoyage", "Nettoyage"],
  ["inclutSecurite", "Sécurité"],
  ["inclutParking", "Parking"],
];

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const e = await getEspace(params.slug);
  if (!e) return { title: "Espace" };
  const zone = [e.quartier, e.commune].filter(Boolean).join(", ");
  const description = `${e.nom.trim()} : ${(ESPACE_TYPE_LABEL[e.type] ?? "Espace événementiel").toLowerCase()} à ${zone}, de ${e.capaciteMin} à ${e.capaciteMax} personnes. Réservez votre date sur Moboo.ci.`;
  const title = venueSeoTitle({ name: e.nom, label: ESPACE_TYPE_LABEL[e.type] ?? "Espace événementiel", place: e.commune });
  return {
    title,
    description,
    alternates: { canonical: `/espace/${e.slug}` },
    openGraph: { title, description, url: `/espace/${e.slug}`, images: sharePhoto([e.photoPrincipaleUrl, ...(e.photos ?? [])], title) },
  };
}

export default async function EspacePage({ params }: { params: { slug: string } }) {
  const e = await getEspace(params.slug);
  if (!e) notFound();

  const zone = [e.quartier, e.commune].filter(Boolean).join(", ") || "Côte d'Ivoire";
  const tarifs = (e.tarifs ?? []).filter((t) => (t.prix ?? 0) > 0);
  const des = fromTarif(tarifs);
  const aPartir = des?.prix ?? null;
  const unite = uniteTarif(des?.type);
  const travail = isWorkspace(e.type);
  const photos = [e.photoPrincipaleUrl, ...(e.photos ?? [])].filter(Boolean) as string[];
  const [occupied, similar, cond, reviews, settings] = await Promise.all([
    getEspaceOccupied(e.id),
    similarEspaces({ commune: e.commune, excludeId: e.id }).catch(() => []),
    getEspaceConditions(e.id),
    getStayReviews("espace", e.id),
    getSiteSettings(),
  ]);
  const path = `/espace/${e.slug || e.id}`;
  const typeLabel = ESPACE_TYPE_LABEL[e.type] ?? "Espace";

  const facts: Fact[] = [
    { icon: Icons.home, label: "Type", value: typeLabel },
    { icon: Icons.users, label: "Capacité", value: `${e.capaciteMin}–${e.capaciteMax} pers.` },
  ];
  if (e.postes) facts.push({ icon: Icons.users, label: "Location", value: `Au poste · ${e.postes} places` });
  if (e.superficie) facts.push({ icon: Icons.area, label: "Superficie", value: `${e.superficie} m²` });
  if (e.horaireOuverture && e.horaireFermeture) facts.push({ icon: Icons.clock, label: "Horaires", value: `${e.horaireOuverture} – ${e.horaireFermeture}` });
  // Le prix n'est pas répété ici : il est en tête de la carte de réservation.
  if (e.cautionMontant) facts.push({ icon: Icons.shield, label: "Caution", value: formatXOF(e.cautionMontant) });

  // Réservation en ligne (acompte et solde gardés par Moboo) : conditions réglées au back-office.
  const steps = [
    { title: "Envoyez votre demande", text: `Choisissez la date et ${travail ? "le motif" : "le type d'événement"} : c'est gratuit et sans engagement.` },
    { title: "Le propriétaire confirme", text: "Il valide la date et le prix depuis son appli Moboo Event." },
    ...(e.postes
      ? [{ title: "Payez votre place en ligne", text: `La totalité se paie par mobile money${tarifs.some((t) => t.type === "heure") ? `, dans les ${cond.courte.payHours} heures pour une réservation à l'heure` : ""}. L'argent est gardé par Moboo et versé au propriétaire après votre venue.` }]
      : cond.mode === "DIRECT"
      ? [
        { title: `Bloquez la date avec ${cond.depositPercent} % d'acompte`, text: "Paiement par mobile money, gardé par Moboo jusqu'après l'événement." },
        {
          title: "Visitez la salle, puis payez le reste au propriétaire",
          text: "Si la salle n'est pas conforme à l'annonce, signalez-le depuis « Mes réservations » : l'acompte vous est remboursé à 100 %. Sinon, vous payez le reste directement au propriétaire et vous le confirmez sur Moboo."
            + (cond.canChooseMoboo ? " Vous préférez tout payer en ligne ? C'est possible : choisissez-le en envoyant votre demande." : ""),
        },
      ]
      : [{ title: `Bloquez la date avec ${cond.depositPercent} % d'acompte`, text: `Paiement par mobile money, gardé par Moboo jusqu'après l'événement. Le solde se paie en ligne ${cond.soldeDaysBefore} jours avant.` }]),
    ...(!e.postes && tarifs.some((t) => t.type === "heure") && travail
      ? [{ title: "Réservation à l'heure", text: cond.main?.actif ? `En ligne, vous payez la totalité dans les ${cond.courte.payHours} heures après l'accord du propriétaire.` : `Pas d'acompte ni de reste : vous payez la totalité dans les ${cond.courte.payHours} heures après l'accord du propriétaire.` }]
      : []),
    ...(cond.main?.actif && (e.postes || tarifs.some((t) => t.type === "heure" || t.type === "demi_journee"))
      ? [{ title: "Petite réservation : payez en arrivant", text: `Jusqu'à ${formatXOF(cond.main.plafond)}, à l'heure, au poste ou à la demi-journée : si le propriétaire l'accepte, vous le payez à votre arrivée, jamais avant.` }]
      : []),
    { title: "Le jour J", text: `Vous recevez un code à donner au propriétaire à votre arrivée, et une page à partager à vos ${travail ? "participants" : "invités"}.` },
  ];
  if (e.cautionMontant) {
    steps.push({ title: "Caution restituée", text: `Une caution de ${formatXOF(e.cautionMontant)} est demandée et restituée après l'événement si tout est en ordre.` });
  }
  const hasMap = e.latitude != null && e.longitude != null;
  const summary = [typeLabel, `${e.capaciteMin} à ${e.capaciteMax} personnes`, e.superficie ? `${e.superficie} m²` : null];
  const meta = <DetailMeta reference={e.reference} updatedAt={e.updatedAt} />;
  const person: HeroPerson | null = e.host ? {
    role: "Hôte",
    name: displayName(e.host.name),
    photoUrl: e.host.avatarUrl,
    sub: e.host.listingsCount > 1 ? `${e.host.listingsCount} espaces sur Moboo.ci` : "Hôte Moboo.ci",
  } : null;

  return (
    <div className="container-page py-8 pb-28 lg:pb-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EventVenue",
          name: e.nom,
          description: e.description ?? undefined,
          url: `${SITE_URL}/espace/${e.slug}`,
          image: Array.from(new Set(photos)).slice(0, 5).map((p) => photoUrl(p, SITE_URL)),
          maximumAttendeeCapacity: e.capaciteMax,
          address: { "@type": "PostalAddress", addressLocality: e.commune, addressCountry: "CI" },
          // Avis approuvés : étoiles dans Google.
          ...(reviews.count && reviews.average ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.count, bestRating: 5, worstRating: 1 },
            review: reviews.items.slice(0, 5).map((v) => ({
              "@type": "Review", author: { "@type": "Person", name: v.authorName }, datePublished: v.createdAt.slice(0, 10),
              reviewRating: { "@type": "Rating", ratingValue: v.rating, bestRating: 5 }, reviewBody: v.comment,
            })),
          } : {}),
        }}
      />
      {(() => {
        const v = videoLd({ url: e.videoUrl, name: `Vidéo : ${e.nom}`, description: e.description, thumbnail: photos[0], uploadDate: e.updatedAt });
        return v ? <JsonLd data={v} /> : null;
      })()}

      <DetailHero
        bannerStyle={(await getSiteSettings()).listing.bannerStyle}
        photos={photos}
        videoUrl={await canonicalVideoUrl(e.videoUrl)}
        backHref="/annonces?transaction=event"
        rating={reviews.count ? (
          <a href="#avis" className="rounded-full px-2 py-0.5 hover:bg-slate-100" title="Voir les avis">
            <CardRating rating={reviews.average} count={reviews.count} />
          </a>
        ) : null}
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: "Espaces", href: "/annonces?transaction=event" },
          ...(e.commune ? [{ label: e.commune, href: `/annonces?transaction=event&q=${encodeURIComponent(e.commune)}` }] : []),
          { label: e.nom },
        ]}
        badges={
          <>
            <span className="rounded-md bg-ink/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{typeLabel}</span>
            {e.accepteReservationAuto ? <span className="chip">Confirmation rapide</span> : null}
          </>
        }
        title={e.nom}
        photoAlt={venueSeoTitle({ name: e.nom, label: typeLabel, place: e.commune })}
        zone={zone}
        summary={summary}
        price={
          aPartir ? (
            <p className="text-lg font-extrabold text-ink">
              <span className="text-sm font-medium text-muted">dès </span>
              {formatXOF(aPartir)}
              {unite ? <span className="text-sm font-medium text-muted"> {unite}</span> : null}
            </p>
          ) : null
        }
        meta={meta}
        person={person}
        property={mapEspace(e)}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <DetailIntro summary={summary} meta={meta} />
          <KeyFacts items={facts} />

          {e.description ? (
            <Section title="À propos de cet espace">
              <ReadMore text={e.description} />
            </Section>
          ) : null}

          {e.equipementsInclus?.length ? (
            <Section title="Équipements inclus">
              <FeatureList items={e.equipementsInclus} />
            </Section>
          ) : null}

          {tarifs.length ? (
            <Section title="Formules et tarifs">
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {tarifs.map((t, i) => {
                  const inclus = INCLUS.filter(([k]) => t[k]).map(([, l]) => l);
                  const meta = [
                    t.type && TARIF_TYPE[t.type] && TARIF_TYPE[t.type] !== t.nom ? TARIF_TYPE[t.type] : null,
                    t.dureesIncluses && !uniteTarif(t.type) && !e.postes ? `${t.dureesIncluses} h incluses` : null,
                    t.prixHeureSup ? `heure sup. ${formatXOF(t.prixHeureSup)}` : null,
                  ].filter(Boolean);
                  return (
                    <div key={t.id ?? i} className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{t.nom ?? "Formule"}</p>
                          {meta.length ? <p className="text-sm text-muted">{meta.join(" · ")}</p> : null}
                        </div>
                        <p className="shrink-0 font-bold text-ink">{formatXOF(t.prix ?? null)}{uniteTarif(t.type) || e.postes ? <span className="text-xs font-medium text-muted"> {[uniteTarif(t.type), e.postes ? "par poste" : ""].filter(Boolean).join(" ")}</span> : null}</p>
                      </div>
                      {inclus.length ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {inclus.map((l) => <span key={l} className="chip text-xs">{l} inclus</span>)}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Section>
          ) : null}

          {e.reglesInternes ? (
            <Section title="Règlement intérieur">
              <ReadMore text={e.reglesInternes} lines={5} />
            </Section>
          ) : null}

          {hasMap ? (
            <Section title="Où se situe l'espace">
              <LocationMap
                lat={e.latitude!}
                lng={e.longitude!}
                label={zone}
                approximate
                note="Zone approximative — l'adresse exacte vous est envoyée à la confirmation."
              />
            </Section>
          ) : null}

          <Section title="Comment se passe la réservation">
            <BookingSteps steps={steps} />
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <span className="font-semibold text-ink">Annulation{cond.mode === "DIRECT" && !e.postes ? " (sur l'acompte)" : ""} :</span>{" "}
              {[
                e.postes ? null : `remboursé à 100 % jusqu'à ${cond.freeCancelDays} jours avant ${travail ? "la date" : "l'événement"}, à ${cond.halfCancelPercent} % jusqu'à ${cond.halfCancelDays} jours avant, puis non remboursé`,
                e.postes ? regleAnnulation("journee", e.postes, cond.courte, cond.mois) : travail && tarifs.some((t) => t.type === "heure") ? `À l'heure : ${regleAnnulation("heure", null, cond.courte, cond.mois)}` : null,
                travail && tarifs.some((t) => t.type === "mois") ? `Au mois : ${regleAnnulation("mois", null, cond.courte, cond.mois)}` : null,
              ].filter(Boolean).join(". ")}.{" "}
              Si le propriétaire ou Moboo annule, vous êtes remboursé à 100 %.
            </p>
          </Section>

          <StayReviewsSection type="espace" id={e.id} path={path} data={reviews} moderation={settings.reviews.moderation !== false} />

          {e.host ? <HostCard host={e.host} noun="espace" /> : null}
        </div>

        <aside id="reserver" className="min-w-0 scroll-mt-24">
          <LiveSignals type="espace" id={e.id} className="mb-4" />
          <AsidePerson person={person} />
          <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-2">
            <EspaceBooking espaceId={e.id} champs={e.champs} flow={settings.bookingWidget.eventFlow} travail={travail} capaciteMax={e.capaciteMax} occupied={occupied} fromPrice={aPartir} fromUnit={unite} courte={cond.courte} mois={cond.mois} depositPercent={cond.depositPercent} mode={cond.mode} canChooseMoboo={cond.canChooseMoboo} soldeDaysBefore={cond.soldeDaysBefore} main={cond.main} />
            <VisitRequest espaceId={e.id} />
          </div>
        </aside>
      </div>

      {similar.length > 0 ? (
        <section className="mt-14">
          <h2 className="font-display text-xl font-bold text-ink">{travail ? "D'autres espaces à réserver" : "D'autres espaces pour votre événement"}</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((p) => <PropertyCard key={p.id} p={p} />)}
          </div>
        </section>
      ) : null}

      <MobileBookBar price={aPartir} unit={unite} prefix="dès" cta="Choisir une date" />
    </div>
  );
}
