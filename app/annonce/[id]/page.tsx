import { sharePhoto } from "@/lib/share-image";
import { Suspense } from "react";
import { ListingViewBeacon } from "@/components/stats-beacons";
import { viewsLabel } from "@/lib/real-visitor";
import { LivePartners, LiveSignals } from "@/components/deferred-blocks";
import { videoLd, SITE_URL } from "@/lib/structured-data";
import { ReviewsSection } from "@/components/reviews";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { listingIdFrom, listingPath, listingShortPath } from "@/lib/listing-url";
import { formatXOF, getListing, getClosedListing } from "@/lib/api";
import { mapListing, similarListings } from "@/lib/property";
import { ReadMore } from "@/components/detail-actions";
import { ReportButton } from "@/components/report-button";
import { NotMeButton } from "@/components/not-me-button";
import { getOwnerConfirmPublic } from "@/lib/owner-confirm";
import { AsidePerson, DetailHero, DetailIntro, type HeroPerson } from "@/components/detail-hero";
import {
  DetailMeta, FeatureList, Icons as I, JsonLd, KeyFacts, Section, displayName, type Fact,
} from "@/components/detail";
import { LocationMap } from "@/components/location-map";
import { PropertyCard } from "@/components/property-card";
import { InquiryForm } from "@/components/inquiry-form";
import { trackAdClick, zoneKey } from "@/lib/ads";
import { AdSlot } from "@/components/ad-slot";
import { VisitForm } from "@/components/visit-form";
import { MobileContactBar } from "@/components/mobile-contact-bar";
import { ContactLink } from "@/components/contact-link";
import { getCoContact } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";
import { getProReviews } from "@/lib/pro-reviews";
import { waMessage, waNumber } from "@/lib/whatsapp";
import { customDisplay, parseListingForm } from "@/lib/listing-form";
import { CustomSections } from "@/components/listing-custom-sections";
import { photoUrl } from "@/lib/img";
import { listingSeoDescription, listingSeoTitle, priceOk } from "@/lib/listing-seo-title";
import { relatedPages } from "@/lib/listing-links";
import { getSeoLinks } from "@/lib/seo";
import { RelatedSearches } from "@/components/related-searches";
import { getTaxonomies, typeLabel } from "@/lib/taxonomies";
import { questionVisite } from "@/lib/champs-reservation";
import { ClosedListingView } from "@/components/closed-listing-view";
import { closedText } from "@/lib/closed-listing";
import { ListingReservation } from "@/components/listing-reservation";
import { MarketPrice } from "@/components/market-price";
import { getMarketEstimate } from "@/lib/prices";
import { isOn } from "@/lib/flags";
import { canonicalVideoUrl } from "@/lib/video-resolve";

export const revalidate = 60;

const TX_LABEL: Record<string, string> = { rent: "À louer", sale: "À vendre" };

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const l = await getListing(listingIdFrom(params.id));
  if (!l) {
    // Louée, vendue ou retirée : utile au visiteur, mais hors de Google.
    const c = await getClosedListing(listingIdFrom(params.id));
    return c ? { title: closedText(c, "", "").title, robots: { index: false, follow: true } } : { title: "Annonce" };
  }
  const seoTitle = listingSeoTitle(l);
  const description = listingSeoDescription(l, formatXOF);
  return {
    title: seoTitle,
    description,
    // Même bien publié deux fois par le même annonceur : Google ne retient que l'annonce gardée.
    alternates: { canonical: listingPath(l.copyOf ?? l) },
    openGraph: { title: seoTitle, description, url: listingPath(l), images: sharePhoto(l.photos, seoTitle) },
  };
}

export default async function AnnoncePage({ params, searchParams }: { params: { id: string }; searchParams: { sp?: string; ref?: string } }) {
  const l = await getListing(listingIdFrom(params.id));
  if (!l) {
    const closed = await getClosedListing(listingIdFrom(params.id));
    if (!closed) notFound();
    return <ClosedListingView l={closed} param={params.id} />;
  }
  // Lien d'un confrère (collaboration) : son contact remplace celui de l'annonceur.
  const co = await getCoContact(l.id, typeof searchParams?.ref === "string" ? searchParams.ref : undefined);
  const coRef = co ? searchParams.ref : undefined;
  // Lien TikTok court (partagé depuis l'application) : lu dans l'annonce, sans ouvrir TikTok.
  const videoUrl = await canonicalVideoUrl(l.videoUrl);
  // Ancienne adresse (identifiant seul) ou titre modifié : redirection 301 vers l'adresse descriptive.
  const path = listingPath(l);
  if (`/annonce/${decodeURIComponent(params.id)}` !== path) {
    const q = new URLSearchParams(Object.entries({ sp: searchParams?.sp, ref: searchParams?.ref }).filter(([, v]) => typeof v === "string" && v) as [string, string][]).toString();
    permanentRedirect(q ? `${path}?${q}` : path);
  }
  // Arrivée depuis une annonce sponsorisée : clic compté pour l'annonceur.
  if (searchParams?.sp) trackAdClick("boost", searchParams.sp);
  // Agent ou agence rattaché, sinon le compte qui a publié : profil, note et avis.
  const proUsername = co ? null : l.agent?.username || l.owner?.username || null;
  // Tout ce qui ne dépend pas d'une autre lecture part en même temps.
  const [market, ownerConfirm, links, settings, tax, similar, proReviews] = await Promise.all([
    isOn("prix.repere-fiche").then((on) => (on ? getMarketEstimate(l.id) : null)), getOwnerConfirmPublic(),
    l.listingKind === "event" ? [] : getSeoLinks(true), getSiteSettings(), getTaxonomies(),
    getSiteSettings().then((s) => (s.listing.showSimilar
      ? similarListings(l.id, s.listing.similarCount)
      : [])),
    getSiteSettings().then((s) => (proUsername && s.reviews.enabled && s.reviews.onPros ? getProReviews(proUsername) : null)),
  ]);

  // Pages de quartier du même bien : fil d'Ariane et « Continuer la recherche ».
  const related = relatedPages({ ...l, furnished: l.listingKind === "furnished" }, links);
  const zone = [l.quartier, l.commune, l.city].filter(Boolean).join(", ") || "Côte d'Ivoire";
  // Numéro WhatsApp au format international (premier numéro si le champ en contient deux).
  const phoneDigits = waNumber((co ? co.whatsapp || co.phone : null) || l.agent?.whatsapp || l.agent?.phone || l.contactPhone || l.owner?.whatsapp || l.owner?.phone) ?? "";
  // Sections affichées, extrait, biens similaires : back-office → Détails de la propriété.
  const { listing: cfg, general, print, moderation, forms, reviews: reviewsCfg, bookingWidget } = settings;
  const TYPE = (slug: string) => typeLabel(tax, slug);

  const specs: Fact[] = [
    { icon: I.home, label: "Type", value: TYPE(l.propertyType) },
  ];
  if (l.bedrooms != null) specs.push({ icon: I.bed, label: "Chambres", value: String(l.bedrooms) });
  if (l.bathrooms != null) specs.push({ icon: I.bath, label: "Douches", value: String(l.bathrooms) });
  if (l.garage != null && l.garage > 0) specs.push({ icon: I.car, label: "Garage", value: String(l.garage) });
  const dt = l.details ?? {};
  if (l.surface != null) specs.push({ icon: I.area, label: "Surface", value: `${l.surface} ${dt.sizeUnit || "m²"}` });
  if (dt.landArea) specs.push({ icon: I.area, label: "Terrain", value: `${dt.landArea} ${dt.landAreaUnit || "m²"}` });
  if (dt.garageSize) specs.push({ icon: I.car, label: "Taille du garage", value: dt.garageSize });
  if (l.yearBuilt != null && l.yearBuilt > 0) specs.push({ icon: I.cal, label: "Année", value: String(l.yearBuilt) });

  if (l.transaction === "sale" && l.surface && l.price / l.surface >= 100 && l.propertyType === "terrain") {
    specs.push({ icon: I.tag, label: "Prix au m²", value: formatXOF(l.price / l.surface) });
  }
  const features = l.features ?? [];
  // Prix tel que saisi dans l'application : condition (« À partir de »), fréquence, prix promotionnel.
  const promo = dt.secondaryPrice && dt.secondaryPrice > 0 && dt.secondaryPrice < l.price ? dt.secondaryPrice : null;
  const postfix = dt.pricePostfix || (l.transaction === "rent" ? "/ mois" : "");
  const priceView = (big: string) => (
    <>
      {dt.pricePrefix ? <span className="mr-1 text-sm font-medium text-muted">{dt.pricePrefix}</span> : null}
      <span className={big}>{formatXOF(promo ?? l.price)}</span>
      {postfix ? <span className="text-sm font-medium text-muted"> {postfix}</span> : null}
      {promo ? <span className="ml-2 text-sm font-medium text-muted line-through">{formatXOF(l.price)}</span> : null}
    </>
  );
  const floorPlans = (dt.floorPlans ?? []).filter((p) => p.title || p.image);
  // Champs créés dans le back-office (Formulaires) : seulement les champs publics encore actifs,
  // rangés par rubrique (Prix et conditions, Eau et électricité, Papiers…).
  const customDefs = parseListingForm(forms.listingForm).custom.filter((f) => f.visibility !== "private" && f.mode !== "hidden");
  const rows = customDefs
    .map((f) => ({ f, title: f.label, value: customDisplay(f, dt.custom?.[f.key]), list: f.type === "multiselect" && Array.isArray(dt.custom?.[f.key]) ? (dt.custom?.[f.key] as string[]) : null }))
    .filter((r) => r.value);
  const GROUP_ORDER = ["Prix et conditions", "Le bien", "Eau, électricité et commodités", "Localisation", "Papiers", "Disponibilité"];
  const groups = Array.from(new Set([...GROUP_ORDER, ...rows.map((r) => r.f.group || "")]))
    .filter(Boolean).map((g) => ({ title: g, rows: rows.filter((r) => r.f.group === g) })).filter((g) => g.rows.length);
  const additional = [...rows.filter((r) => !r.f.group), ...(dt.additional ?? [])];
  const pieces = Number(dt.custom?.pieces) || 0;
  if (pieces > 0) specs.unshift({ icon: I.bed, label: "Pièces", value: String(pieces) });
  // Location au mois : somme à prévoir à l'entrée (caution + avance + frais d'agence en mois).
  const months = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const feeMonths = (() => { const m = String(dt.custom?.frais_agence ?? "").match(/^(\d+) mois/); return m ? Number(m[1]) : 0; })();
  const entryMonths = months(dt.custom?.caution_mois) + months(dt.custom?.avance_mois) + feeMonths;
  const monthly = l.transaction === "rent" && (!dt.pricePostfix || /mois/i.test(dt.pricePostfix)) && l.listingKind === "classic";
  const entryTotal = monthly && entryMonths > 0 ? l.price * entryMonths : 0;
  const tour = dt.virtualTour?.startsWith("https://") ? dt.virtualTour : null;
  const units = (l.units ?? []).filter((u) => u?.title);
  const txLabel = l.transaction === "rent" ? "À louer" : "À vendre";

  const barPhone = (co ? co.phone || co.whatsapp : null) || l.agent?.phone || l.contactPhone || l.owner?.phone;
  const barWhatsapp = (co ? co.whatsapp || co.phone : null) || l.agent?.whatsapp || l.contactPhone || l.owner?.whatsapp || l.owner?.phone;
  const isReservable = l.listingKind === "furnished" || l.listingKind === "event";
  // Message WhatsApp pré-rempli (comme Houzez) : texte du back-office → Détails de la propriété → Messages WhatsApp.
  const contactName = (co?.name || l.agent?.name || l.owner?.name || l.contactName || "").trim();
  const waText = encodeURIComponent(waMessage(isReservable ? cfg.waFurnished : cfg.waListing, {
    titre: l.title, type: txLabel.toLowerCase(), ref: l.id.slice(0, 8).toUpperCase(), prix: formatXOF(l.price),
    ville: [l.commune, l.city].filter(Boolean).join(", "), lien: `${(cfg.waLinkBase || SITE_URL).replace(/\/+$/, "")}${listingShortPath(l)}`,
    prenom: l.agent?.kind === "agency" ? contactName : contactName.split(" ")[0], nom: contactName,
  }));

  // Agent / agence rattaché (reprise WP), sinon le compte qui a publié : le nom seul (sans « Annonceur : »),
  // cliquable vers son profil Moboo.ci, avec la note et le nombre d'avis de ce profil.
  const proHref = proUsername ? `/pro/${proUsername}` : null;
  const showProReviews = !!proUsername && reviewsCfg.enabled && reviewsCfg.onPros;
  const proStats = proReviews?.enabled ? { rating: proReviews.aggregates.assez_d_avis ? proReviews.aggregates.note_globale : null, reviews: proReviews.aggregates.nb_avis } : {};
  const person: HeroPerson | null = co
    ? { role: co.accountType === "entreprise" ? "Agence partenaire" : "Agent partenaire", name: co.name, photoUrl: co.photo, sub: "Partenaire Moboo pour cette annonce" }
    : l.agent
    ? {
        role: l.agent.kind === "agency" ? "Agence" : "Agent", showRole: false, href: proHref, ...proStats,
        name: l.agent.name,
        photoUrl: l.agent.photoUrl,
        sub: [l.agent.position, l.agent.company].filter(Boolean).join(" · ") || l.agent.serviceArea || (l.agent.kind === "agency" ? "Agence immobilière" : "Agent immobilier"),
      }
    : l.owner
      ? { role: "", showRole: false, href: proHref, ...proStats, name: l.owner.name, photoUrl: l.owner.photoUrl, sub: "Contact direct, sans commission", verified: !!l.owner.verified, businessVerified: !!l.owner.businessVerified }
      : l.contactName
        ? { role: "", showRole: false, name: displayName(l.contactName), sub: "Contact direct, sans commission" }
        : null;

  // Phrase de résumé : « À vendre : villa · 3 chambres · 2 salles de bain · 250 m² ».
  // (Sur mobile les badges portent déjà la transaction : on n'y reprend que les chiffres.)
  const summary = [
    `${txLabel} : ${TYPE(l.propertyType).toLowerCase()}`,
    l.bedrooms ? `${l.bedrooms} chambre${l.bedrooms > 1 ? "s" : ""}` : null,
    l.bathrooms ? `${l.bathrooms} salle${l.bathrooms > 1 ? "s" : ""} de bain` : null,
    l.surface ? `${l.surface} m²` : null,
  ];
  // Annonce reprise de l'ancien site (référence) : `createdAt` est le jour de la reprise, pas celui de la publication.
  const meta = <DetailMeta reference={l.reference} updatedAt={l.reference && l.updatedAt === l.createdAt ? undefined : l.updatedAt} createdAt={l.createdAt} views={viewsLabel(l.viewCounts, cfg)} />;

  return (
    <div className="container-page py-8 pb-24 lg:pb-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: l.title,
          description: l.description?.replace(/<[^>]*>|&nbsp;/g, " ").trim() ? l.description : listingSeoDescription(l, formatXOF),
          url: `${SITE_URL}${path}`,
          image: (l.photos ?? []).slice(0, 5).map((p) => photoUrl(p, SITE_URL)),
          ...(l.reference ? {} : { datePosted: l.createdAt }),
          // Prix manifestement mal saisi (« 800 FCFA ») : affiché sur la page, pas annoncé à Google.
          ...(priceOk(l.price, l.transaction) ? { offers: {
            "@type": "Offer",
            price: l.price,
            priceCurrency: "XOF",
            businessFunction: l.transaction === "rent" ? "http://purl.org/goodrelations/v1#LeaseOut" : "http://purl.org/goodrelations/v1#Sell",
          } } : {}),
          address: { "@type": "PostalAddress", addressLocality: l.commune ?? l.city, addressRegion: l.city, addressCountry: "CI" },
        }}
      />
      {(() => {
        // Vidéo de l'annonce : éligible aux résultats vidéo de Google.
        const v = cfg.showVideo ? videoLd({ url: videoUrl, name: `Vidéo : ${l.title}`, description: l.description, thumbnail: l.photos?.[0], uploadDate: l.createdAt ?? l.updatedAt }) : null;
        return v ? <JsonLd data={v} /> : null;
      })()}

      <ListingViewBeacon listingId={l.id} />
      <DetailHero
        bannerStyle={cfg.bannerStyle}
        printHref={print.enabled ? `${path}/imprimer` : undefined}
        photos={l.photos}
        videoUrl={cfg.showVideo ? videoUrl : null}
        backHref={`/annonces?transaction=${l.transaction}`}
        breadcrumbs={[
          { label: "Accueil", href: "/" },
          { label: txLabel, href: `/annonces?transaction=${l.transaction}` },
          ...(related.crumb ? [related.crumb] : l.commune ? [{ label: l.commune, href: `/annonces?transaction=${l.transaction}&q=${encodeURIComponent(l.commune)}` }] : []),
          { label: l.title },
        ]}
        badges={
          <>
            <span className="rounded-md bg-ink/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white"
              style={l.listingKind === "classic" && l.statusLabel?.color ? { background: l.statusLabel.color } : undefined}>
              {l.listingKind === "furnished" ? "Meublé" : l.listingKind === "event" ? "Événementiel" : l.statusLabel?.label ?? TX_LABEL[l.transaction] ?? l.transaction}
            </span>
            <span className="chip">{TYPE(l.propertyType)}</span>
            {l.featured ? <span className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">★ En vedette</span> : null}
            {l.inspected ? <span className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white" title="Un agent Moboo a visité ce bien : il existe et correspond à l’annonce.">✓ Bien vérifié par Moboo</span> : null}
            {(l.labels ?? []).map((lb) => <span key={lb.slug} className="rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white" style={{ background: lb.color ?? "#334155" }}>{lb.label}</span>)}
          </>
        }
        title={l.title}
        photoAlt={listingSeoTitle(l)}
        zone={zone}
        summary={summary.slice(1)}
        price={
          <p className="text-xl font-extrabold text-brand-800">{priceView("")}</p>
        }
        meta={meta}
        person={person}
        property={mapListing(l)}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <DetailIntro summary={summary} meta={meta} />
          <KeyFacts items={specs} />

          {l.description ? (
            <Section title="Description">
              <ReadMore text={l.description} words={general.excerptEnabled ? general.excerptWords : 0} label={general.readMoreText} />
            </Section>
          ) : null}

          {cfg.showFeatures && features.length > 0 ? (
            <Section title="Équipements">
              <FeatureList items={features} />
            </Section>
          ) : null}

          <CustomSections groups={groups} entry={entryTotal > 0 ? { total: entryTotal, caution: months(dt.custom?.caution_mois), avance: months(dt.custom?.avance_mois), fee: feeMonths } : null} />

          {additional.length > 0 || dt.postalCode ? (
            <Section title="Détails supplémentaires">
              <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                {additional.map((a, i) => (
                  <div key={String(a.title) + i} className="flex justify-between gap-4 border-b border-slate-100 py-2">
                    <dt className="text-muted">{a.title}</dt>
                    <dd className="text-right font-semibold text-ink">{a.value}</dd>
                  </div>
                ))}
                {dt.postalCode ? (
                  <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
                    <dt className="text-muted">Code postal</dt>
                    <dd className="text-right font-semibold text-ink">{dt.postalCode}</dd>
                  </div>
                ) : null}
              </dl>
            </Section>
          ) : null}

          {tour ? (
            <Section title="Visite virtuelle 360°">
              <div className="aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <iframe src={tour} title="Visite virtuelle 360°" className="h-full w-full" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" allowFullScreen loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-fullscreen" />
              </div>
            </Section>
          ) : null}

          {floorPlans.length > 0 ? (
            <Section title={`Plans (${floorPlans.length})`}>
              <div className="space-y-3">
                {floorPlans.map((p, i) => (
                  <details key={p.title + i} className="rounded-2xl border border-slate-200 bg-white p-4" open={i === 0}>
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold text-ink">
                      <span>{p.title || `Plan ${i + 1}`}</span>
                      <span className="flex flex-wrap gap-3 text-xs font-medium text-muted">
                        {p.rooms ? <span>{p.rooms} ch.</span> : null}
                        {p.baths ? <span>{p.baths} sdb</span> : null}
                        {p.size ? <span>{p.size}</span> : null}
                        {p.price ? <span className="font-semibold text-ink">{p.price}</span> : null}
                      </span>
                    </summary>
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt={p.title || "Plan"} loading="lazy" className="mt-3 max-h-[32rem] w-full rounded-xl object-contain" />
                    ) : null}
                    {p.description ? <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{p.description}</p> : null}
                  </details>
                ))}
              </div>
            </Section>
          ) : null}

          {units.length > 0 ? (
            <Section title={`Unités disponibles (${units.length})`}>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Unité</th>
                      <th className="px-4 py-2.5 font-semibold">Type</th>
                      <th className="px-4 py-2.5 font-semibold">Chambres</th>
                      <th className="px-4 py-2.5 font-semibold">Sdb</th>
                      <th className="px-4 py-2.5 font-semibold">Surface</th>
                      <th className="px-4 py-2.5 font-semibold">Disponibilité</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Prix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {units.map((u, i) => (
                      <tr key={u.title + i}>
                        <td className="px-4 py-3 font-semibold text-ink">{u.title}</td>
                        <td className="px-4 py-3 text-slate-600">{u.type || "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{u.beds || u.bedrooms || "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{u.baths || u.bathrooms || "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{u.size ? `${u.size.replace(/\s*m(²|2)?$/i, "")} ${u.sizeUnit || "m²"}` : "—"}</td>
                        <td className="px-4 py-3 text-slate-600">{u.availability || "—"}</td>
                        <td className="px-4 py-3 text-right font-semibold text-ink">{u.price ? formatXOF(u.price) : "Sur demande"}{u.price && u.priceUnit ? <span className="text-xs font-medium text-muted"> {u.priceUnit}</span> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          ) : null}

          {cfg.showMap && l.latitude != null && l.longitude != null ? (
            <Section title="Localisation">
              <LocationMap lat={l.latitude} lng={l.longitude} label={zone} />
            </Section>
          ) : null}

          {l.listingKind === "classic" || !l.listingKind ? <Suspense fallback={null}><ReviewsSection type="listing" id={l.id} path={path} /></Suspense> : null}

          {dt.disclaimer ? <p className="rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-muted">{dt.disclaimer}</p> : null}

          {!isReservable ? (
            <Section title="Conseils avant de vous engager">
              <ul className="space-y-2 text-sm text-slate-600">
                {[
                  "Visitez toujours le bien avant de verser de l'argent.",
                  l.transaction === "sale"
                    ? "Vérifiez les documents (ACD, titre foncier, lettre d'attribution) auprès d'un notaire."
                    : "Demandez un contrat de bail écrit et un reçu pour chaque paiement (caution, avance).",
                  "Méfiez-vous des prix anormalement bas ou des demandes d'avance à distance.",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 text-brand-800">{I.shield}</span>
                    {t}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside className="lg:self-start">
          <LiveSignals type="listing" id={l.id} className="mb-4" />
          <AsidePerson person={person} />
          {isReservable ? (
            <ListingReservation
              listingId={l.id}
              mode={l.listingKind === "event" ? "event" : "furnished"}
              price={l.price}
              depositPercent={30}
              champs={l.champs}
              flow={l.listingKind === "event" ? bookingWidget.eventFlow : bookingWidget.stayFlow}
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-baseline gap-x-1">{priceView("text-2xl font-extrabold text-ink")}</div>
              {market ? <MarketPrice e={market} compare={priceOk(l.price, l.transaction)} /> : null}
              {/* Coordonnées de l'agent si rattaché, sinon de l'annonceur. */}
              {phoneDigits ? (
                <div className="mt-4 grid gap-2">
                  <ContactLink listingId={l.id} coRef={coRef} channel="call" href={`tel:${barPhone}`} className="btn-primary w-full bg-brand-800 hover:bg-brand-900">Appeler</ContactLink>
                  <ContactLink listingId={l.id} coRef={coRef} channel="whatsapp" href={`https://wa.me/${phoneDigits}?text=${waText}`} className="btn-ghost w-full" target="_blank" rel="noopener noreferrer">WhatsApp</ContactLink>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">Contact communiqué par l'annonceur.</p>
              )}
              <p className="mt-3 text-xs text-muted">
                {cfg.contactNotice}
              </p>
            </div>
          )}

          {cfg.showVisitForm ? (
            <div className="mt-4">
              <VisitForm listingId={l.id} question={isReservable ? null : questionVisite(l)} />
            </div>
          ) : null}

          {cfg.showContactForm ? (
            <div id="message" className="mt-4 scroll-mt-4">
              <InquiryForm listingId={l.id} title={l.title} coRef={coRef} />
            </div>
          ) : null}

          <LivePartners listingId={l.id} waText={(zone) => encodeURIComponent(`Bonjour, j’ai vu sur Moboo.ci l’annonce « ${l.title} » (réf. ${l.id.slice(0, 8).toUpperCase()}) : ${SITE_URL}${listingShortPath(l)}. Je cherche un bien de ce type à ${zone}, pouvez-vous m’aider ?`)} />

          {/* Emplacement « Pour votre emménagement » (meubles, électroménager, déménageurs, assurance, fibre), ciblé par zone. */}
          <AdSlot slot="listing_mpu" heading="Pour votre emménagement" className="mt-6"
            zone={[l.commune, l.city].filter(Boolean).map((z) => zoneKey(String(z)))}
            type={l.listingKind === "furnished" ? "furnished" : l.transaction === "sale" ? "sale" : "rent"} />

          {moderation.reportsEnabled || ownerConfirm.publicButton ? (
            <div className="mt-4 flex flex-col items-center gap-1.5 text-center">
              {moderation.reportsEnabled ? <ReportButton targetType="listing" targetId={l.id} /> : null}
              {ownerConfirm.publicButton ? <NotMeButton targetType="listing" targetId={l.id} small /> : null}
            </div>
          ) : null}
        </aside>
      </div>

      {similar.length > 0 ? (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold text-ink">Biens similaires</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      ) : null}

      <RelatedSearches links={related.links} />

      <MobileContactBar listingId={l.id} coRef={coRef} phone={barPhone} whatsapp={barWhatsapp} waText={waText}
        bar={cfg} price={l.price} transaction={l.transaction} messageHref={cfg.showContactForm ? "#message" : null}
        person={person ? {
          name: person.name, role: person.role, photoUrl: person.photoUrl, verified: !!(person.verified || person.businessVerified), agency: person.role === "Agence",
          // Toucher le nom : page pro de l'agent, de l'agence ou de l'annonceur.
          href: person.href ?? null,
        } : null} />
    </div>
  );
}
