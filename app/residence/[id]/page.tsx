import { ConversionSignals } from "@/components/conversion-signals";
import { AdSlot } from "@/components/ad-slot";
import { zoneKey } from "@/lib/ads";
import { videoLd } from "@/lib/structured-data";
import { getSignals } from "@/lib/signals";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { residenceIdFrom, residencePath } from "@/lib/listing-url";
import { formatXOF, getResidence, getApartmentOccupied, type OccupiedRange } from "@/lib/api";
import { apartmentLabel, mapResidence, similarResidences } from "@/lib/property";
import { ResidenceBooking, type BookableApt } from "@/components/residence-booking";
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
import { cancellationPolicy } from "@/lib/booking-policy";
import { rulesText } from "@/lib/pricing-rules";
import { img } from "@/lib/img";
import { canonicalVideoUrl } from "@/lib/video-resolve";
import { getResidenceCheck, getResidenceReviews } from "@/lib/stays";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const r = await getResidence(residenceIdFrom(params.id));
  if (!r) return { title: "Résidence" };
  const zone = [r.quartier, r.commune, r.city].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(", ");
  const price = r.minNightlyPrice ? ` dès ${formatXOF(r.minNightlyPrice)} / nuit` : "";
  // Nom saisi en minuscules ou en capitales : forme lisible pour Google.
  const name = r.name === r.name.toLowerCase() || r.name === r.name.toUpperCase() ? r.name.charAt(0).toUpperCase() + r.name.slice(1).toLowerCase() : r.name;
  const title = `${name} – Meublé à ${r.commune || r.city}${price}`;
  const description = `${name} : résidence meublée à ${zone}${price}${r.apartmentsCount > 1 ? `, ${r.apartmentsCount} logements` : ""}. Photos, disponibilités et réservation en ligne sur Moboo.ci, acompte sécurisé.`;
  return {
    title,
    description,
    alternates: { canonical: residencePath(r) },
    openGraph: { title, description, url: residencePath(r), images: r.photos?.slice(0, 1) },
  };
}

const num = (v: unknown) => (v == null || v === "" ? 0 : Number(v) || 0);

export default async function ResidencePage({ params, searchParams }: { params: { id: string }; searchParams: { checkIn?: string; checkOut?: string } }) {
  const r = await getResidence(residenceIdFrom(params.id));
  if (!r) notFound();
  // Ancienne adresse (identifiant seul) ou nom modifié : redirection 301 vers l'adresse descriptive.
  const path = residencePath(r);
  if (`/residence/${decodeURIComponent(params.id)}` !== path) {
    const q = new URLSearchParams(Object.entries({ checkIn: searchParams?.checkIn, checkOut: searchParams?.checkOut }).filter(([, v]) => typeof v === "string" && v) as [string, string][]).toString();
    permanentRedirect(q ? `${path}?${q}` : path);
  }
  // Centre marketing : signaux de conversion (données réelles), selon les dates cherchées.
  const dates = { checkIn: searchParams?.checkIn, checkOut: searchParams?.checkOut };
  const signals = await getSignals("residence", r.id, dates);

  const zone = [r.quartier, r.commune, r.city].filter(Boolean).join(", ") || "Côte d'Ivoire";
  const apts = r.apartments ?? [];
  const photos = [...(r.photos ?? []), ...apts.flatMap((a) => a.photos ?? [])];

  // Logements réservables + dates occupées (calendrier), récupérées côté serveur.
  const bookable: BookableApt[] = apts.map((a) => ({
    id: a.id, type: apartmentLabel(a.type), nightlyPrice: num(a.nightlyPrice), pricingRules: a.pricingRules ?? [],
  }));
  const occupiedByApt: Record<string, OccupiedRange[]> = {};
  const [similar, reviews, check] = await Promise.all([
    similarResidences({ commune: r.commune, city: r.city, excludeId: r.id }).catch(() => []),
    getResidenceReviews(r.id),
    getResidenceCheck(r.id),
    ...bookable.map(async (a) => { occupiedByApt[a.id] = await getApartmentOccupied(a.id); }),
  ]);

  // Caractéristiques clés (comme l'en-tête « valued features » de l'appli).
  const surfaces = apts.map((a) => num(a.surface)).filter(Boolean);
  const deposits = apts.map((a) => num(a.deposit)).filter(Boolean);
  // Fiche meublé (saisie dans Moboo Resi) : un seul logement → ses valeurs ;
  // plusieurs → le maximum (« jusqu'à 6 voyageurs »).
  const maxOf = (k: "maxGuests" | "bedrooms" | "beds" | "bathrooms") => {
    const v = apts.map((a) => num(a[k])).filter(Boolean);
    return v.length ? Math.max(...v) : 0;
  };
  const guests = maxOf("maxGuests"), bedrooms = maxOf("bedrooms"), beds = maxOf("beds"), baths = maxOf("bathrooms");
  const one = apts.length === 1 ? apts[0] : null;
  const checkIn = apts.map((a) => a.checkInTime).find(Boolean);
  const checkOut = apts.map((a) => a.checkOutTime).find(Boolean);
  const minNights = Math.min(...apts.map((a) => num(a.minNights)).filter(Boolean), Infinity);
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

  const facts: Fact[] = [
    { icon: Icons.home, label: "Type", value: one ? apartmentLabel(one.type) : "Résidence meublée" },
  ];
  if (apts.length > 1) facts.push({ icon: Icons.door, label: "Logements", value: String(apts.length) });
  if (guests) facts.push({ icon: Icons.users, label: "Voyageurs", value: one ? String(guests) : `jusqu'à ${guests}` });
  if (bedrooms) facts.push({ icon: Icons.door, label: "Chambres", value: String(bedrooms) });
  if (beds) facts.push({ icon: Icons.bed, label: "Lits", value: String(beds) });
  if (baths) facts.push({ icon: Icons.bath, label: "Salles de bain", value: String(baths) });
  if (surfaces.length) facts.push({ icon: Icons.area, label: "Surface", value: surfaces.length > 1 ? `${Math.min(...surfaces)}–${Math.max(...surfaces)} m²` : `${surfaces[0]} m²` });
  if (checkIn || checkOut) {
    facts.push({ icon: Icons.clock, label: "Arrivée / départ", value: [checkIn ? `dès ${checkIn}` : null, checkOut ? `avant ${checkOut}` : null].filter(Boolean).join(" · ") });
  }
  if (Number.isFinite(minNights) && minNights > 1) facts.push({ icon: Icons.cal, label: "Séjour minimum", value: `${minNights} nuits` });
  // Les prix ne sont pas répétés ici : nuit en tête de la carte de réservation,
  // semaine / mois dans la liste des logements.
  if (deposits.length) facts.push({ icon: Icons.shield, label: "Caution", value: formatXOF(Math.max(...deposits)) });

  const amenities = [...(r.amenities ?? []), ...apts.flatMap((a) => a.amenities ?? [])];
  const rules = apts.map((a) => a.houseRules?.trim()).find(Boolean);
  const services = apts.map((a) => a.services?.trim()).find(Boolean);
  const tour = apts.map((a) => a.virtualTourUrl).find((u) => u && /^https?:\/\//i.test(u));
  const hasMap = r.latitude != null && r.longitude != null;
  // « Logement entier : studio · 2 voyageurs · 1 chambre · 1 lit · 1 salle de bain » (façon Airbnb)
  const summary = [
    one ? `Logement entier : ${apartmentLabel(one.type).toLowerCase()}` : `${apts.length} logements`,
    guests ? (one ? plural(guests, "voyageur", "voyageurs") : `jusqu'à ${guests} voyageurs`) : null,
    bedrooms ? plural(bedrooms, "chambre", "chambres") : null,
    beds ? plural(beds, "lit", "lits") : null,
    baths ? plural(baths, "salle de bain", "salles de bain") : null,
    !guests && !bedrooms && surfaces.length ? `${Math.min(...surfaces)} m²` : null,
  ];
  const meta = <DetailMeta reference={r.reference} updatedAt={r.updatedAt} />;
  const person: HeroPerson | null = r.host ? {
    role: "Hôte",
    name: displayName(r.host.name),
    photoUrl: r.host.avatarUrl,
    sub: r.host.listingsCount > 1 ? `${r.host.listingsCount} logements sur Moboo.ci` : "Hôte Moboo.ci",
  } : null;

  const look = (await getSiteSettings()).bookingWidget;
  const policy = cancellationPolicy((await getSiteSettings()).disputes);
  return (
    <div className="container-page py-8 pb-28 lg:pb-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LodgingBusiness",
          name: r.name,
          description: r.description ?? undefined,
          image: photos.slice(0, 5),
          address: { "@type": "PostalAddress", addressLocality: r.commune ?? r.city, addressRegion: r.city, addressCountry: "CI" },
          priceRange: r.minNightlyPrice ? `${formatXOF(r.minNightlyPrice)} / nuit` : undefined,
          // Confort constaté sur place par un agent Moboo.
          ...(check?.comfort.length ? { amenityFeature: check.comfort.map((c) => ({ "@type": "LocationFeatureSpecification", name: c.label, value: c.good })) } : {}),
          // Avis de séjours vérifiés (check-in réel) : étoiles dans Google.
          ...(reviews?.count && reviews.rating ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.rating, reviewCount: reviews.count, bestRating: 5, worstRating: 1 },
            review: reviews.items.slice(0, 5).map((v) => ({
              "@type": "Review", author: { "@type": "Person", name: v.authorName }, datePublished: v.createdAt.slice(0, 10),
              reviewRating: { "@type": "Rating", ratingValue: v.rating, bestRating: 5 }, reviewBody: v.comment,
            })),
          } : {}),
        }}
      />
      {(() => {
        const v = videoLd({ url: r.videoUrl, name: `Vidéo : ${r.name}`, description: r.description, thumbnail: photos[0], uploadDate: r.updatedAt });
        return v ? <JsonLd data={v} /> : null;
      })()}

      <DetailHero
        bannerStyle={(await getSiteSettings()).listing.bannerStyle}
        photos={photos}
        videoUrl={await canonicalVideoUrl(r.videoUrl)}
        backHref="/annonces?transaction=furnished"
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: "Meublés", href: "/annonces?transaction=furnished" },
          ...(r.commune ? [{ label: r.commune, href: `/annonces?transaction=furnished&q=${encodeURIComponent(r.commune)}` }] : []),
          { label: r.name },
        ]}
        badges={
          <>
            <span className="rounded-md bg-ink/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">Meublé</span>
            <span className="chip">Réservable en ligne</span>
          </>
        }
        title={r.name}
        zone={zone}
        summary={summary}
        price={
          r.minNightlyPrice ? (
            <p className="text-lg font-extrabold text-ink">
              {apts.length > 1 ? <span className="text-sm font-medium text-muted">dès </span> : null}
              {formatXOF(r.minNightlyPrice)}
              <span className="text-sm font-medium text-muted"> / nuit</span>
            </p>
          ) : null
        }
        meta={meta}
        person={person}
        property={mapResidence(r)}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <DetailIntro summary={summary} meta={meta} />
          <KeyFacts items={facts} />

          {r.description ? (
            <Section title="À propos de ce logement">
              <ReadMore text={r.description} />
            </Section>
          ) : null}

          {amenities.length ? (
            <Section title="Équipements">
              <FeatureList items={amenities} />
            </Section>
          ) : null}

          {apts.length ? (
            <Section title={apts.length > 1 ? `Logements disponibles (${apts.length})` : "Le logement"}>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {apts.map((a) => {
                  const cover = a.photos?.[0] ?? r.photos?.[0];
                  const details = [
                    a.maxGuests ? plural(a.maxGuests, "voyageur", "voyageurs") : null,
                    a.bedrooms ? plural(a.bedrooms, "ch.", "ch.") : null,
                    a.beds ? plural(a.beds, "lit", "lits") : null,
                    a.surface ? `${a.surface} m²` : null,
                    a.floor != null ? (a.floor === 0 ? "Rez-de-chaussée" : `${a.floor}e étage`) : null,
                    num(a.weeklyPrice) ? `${formatXOF(a.weeklyPrice)} / semaine` : null,
                    num(a.monthlyPrice) ? `${formatXOF(a.monthlyPrice)} / mois` : null,
                    ...rulesText(num(a.nightlyPrice), a.pricingRules, formatXOF),
                  ].filter(Boolean);
                  return (
                    <div key={a.id} className="flex items-center gap-4 p-4">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img(cover, 320)} alt="" loading="lazy" decoding="async" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{apartmentLabel(a.type)}</p>
                        <p className="truncate text-sm text-muted">{details.length ? details.join(" · ") : "Logement meublé"}</p>
                      </div>
                      <p className="shrink-0 text-right font-bold text-ink">
                        {formatXOF(a.nightlyPrice)}
                        <span className="block text-xs font-medium text-muted">/ nuit</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </Section>
          ) : null}

          {services ? (
            <Section title="Services inclus">
              <p className="whitespace-pre-line text-slate-600">{services}</p>
            </Section>
          ) : null}

          {rules ? (
            <Section title="Règlement intérieur">
              <p className="whitespace-pre-line text-slate-600">{rules}</p>
            </Section>
          ) : null}

          {tour ? (
            <Section title="Visite virtuelle">
              <a href={tour} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-flex">
                Lancer la visite 360° ↗
              </a>
            </Section>
          ) : null}

          {hasMap ? (
            <Section title="Où se situe le logement">
              <LocationMap
                lat={r.latitude!}
                lng={r.longitude!}
                label={zone}
                approximate
                note="Zone approximative — l'adresse exacte vous est envoyée après le paiement de l'acompte."
              />
            </Section>
          ) : null}

          {check ? (
            <Section title="Vérifié sur place par Moboo" id="verifie">
              <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <p className="text-sm text-ink">
                  <span className="mr-2 rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">✓ Vérifié sur place</span>
                  Visite de {check.agent}, agent Moboo, le {new Date(check.visitedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.
                  {check.conformity === "conforme" ? " Logement conforme aux photos." : " Quelques écarts avec l’annonce, précisés ci-dessous."}
                  {check.gpsChecked ? " Position contrôlée sur place." : ""}
                </p>
                {check.comfort.length ? (
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {check.comfort.map((c) => <li key={c.key} className="flex items-center gap-2 text-sm text-ink"><span className={c.good ? "text-emerald-600" : "text-amber-600"}>{c.good ? "✓" : "!"}</span>{c.label}</li>)}
                  </ul>
                ) : null}
                {check.notes ? <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-muted">{check.notes}</p> : null}
                {check.videoUrl ? <a href={check.videoUrl} target="_blank" rel="noopener" className="mt-3 inline-block text-sm font-semibold text-ink underline">Voir la vidéo de la visite</a> : null}
              </div>
            </Section>
          ) : null}

          {reviews?.count ? (
            <Section title={`Avis des voyageurs · ★ ${String(reviews.rating).replace(".", ",")} (${reviews.count})`} id="avis">
              <p className="text-sm text-muted">Uniquement des séjours vérifiés : seuls les voyageurs dont l’arrivée a été enregistrée peuvent noter.</p>
              {reviews.topQualities.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {reviews.topQualities.map((q) => <span key={q.label} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-ink">{q.label} · {q.count}</span>)}
                </div>
              ) : null}
              <ul className="mt-4 space-y-4">
                {reviews.items.slice(0, 6).map((v) => (
                  <li key={v.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-ink">{v.authorName} <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Séjour vérifié</span></span>
                      <span className="text-amber-500" aria-label={`${v.rating} sur 5`}>{"★".repeat(v.rating)}<span className="text-slate-300">{"★".repeat(5 - v.rating)}</span></span>
                    </div>
                    <p className="mt-2 text-ink">{v.comment}</p>
                    {v.reply ? <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-muted"><strong className="text-ink">Réponse de l’hôte :</strong> {v.reply}</p> : null}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <Section title="Garantie d’arrivée Moboo" id="garantie">
            <p className="text-sm text-ink">Votre acompte reste chez Moboo jusqu’à votre arrivée. Logement non conforme, accès impossible, eau ou électricité en panne : signalez-le depuis « Mes réservations », le versement à l’hôte est gelé et notre équipe tranche (remboursement total ou partiel). <a href="/garantie-arrivee" className="font-semibold underline">Comment ça marche</a></p>
            <p className="mt-2 text-sm text-ink"><strong>Annulation :</strong> {policy.cancel} {policy.noShow}</p>
          </Section>

          <Section title="Comment se passe la réservation">
            <BookingSteps
              steps={[
                { title: "Envoyez votre demande", text: "Choisissez vos dates : la demande est gratuite et sans engagement." },
                { title: "L'hôte confirme", text: "Il valide la disponibilité depuis son appli Moboo Resi." },
                { title: "Réglez l'acompte de 30 %", text: "Par mobile money, sécurisé par Moboo. Le solde se règle sur place." },
                { title: "Recevez votre code d'arrivée", text: "Avec l'adresse exacte et le contact de l'hôte pour le jour J." },
              ]}
            />
          </Section>

          {r.host ? <HostCard host={r.host} noun="logement" /> : null}
        </div>

        {/* Carte de réservation avec calendrier (façon Airbnb) */}
        {/* Colonne pleine hauteur : le bloc de réservation suit le défilement (façon Airbnb). */}
        <aside id="reserver" className="min-w-0 scroll-mt-24">
          <ConversionSignals type="residence" id={r.id} initial={signals} checkIn={dates.checkIn} checkOut={dates.checkOut} className="mb-4" />
          <AsidePerson person={person} />
          <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-2">
          {bookable.length > 0 ? (
            <ResidenceBooking apartments={bookable} occupiedByApt={occupiedByApt} depositPercent={30} look={look} />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-ink">{formatXOF(r.minNightlyPrice)}</span>
                <span className="text-sm text-muted">/ nuit</span>
              </div>
              <Link
                href={`/reserver?type=residence&id=${encodeURIComponent(r.id)}`}
                className="btn-primary mt-4 w-full bg-accent-600 hover:bg-accent-700"
              >
                Choisir les dates
              </Link>
            </div>
          )}
          <p className="mt-3 px-1 text-xs text-muted">
            L'adresse exacte est communiquée après le paiement de l'acompte.
          </p>
          </div>
          <AdSlot slot="stay_mpu" type="furnished" className="mt-6" zone={[r.commune, r.city].filter(Boolean).map((z) => zoneKey(String(z)))} />
        </aside>
      </div>

      {similar.length > 0 ? (
        <section className="mt-14">
          <h2 className="font-display text-xl font-bold text-ink">Autres meublés à proximité</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((p) => <PropertyCard key={p.id} p={p} />)}
          </div>
        </section>
      ) : null}

      <MobileBookBar price={r.minNightlyPrice} unit="/ nuit" prefix={apts.length > 1 ? "dès" : undefined} cta={look.buttonText || undefined} color={look.buttonColor} />
    </div>
  );
}
