import { ContactLink } from "@/components/contact-link";
import { ProReviewsSection } from "@/components/pro-reviews/pro-reviews-section";
import { breadcrumbLd, ldJson, SITE_URL } from "@/lib/structured-data";
import { Stars } from "@/components/reviews";
import { getProReviews, slugZone } from "@/lib/pro-reviews";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { formatXOF, getPro, type ProClosedDeal } from "@/lib/api";
import { accountLabel } from "@/lib/accounts";
import { getSiteSettings, roleNames } from "@/lib/settings";
import { VerifiedBadge } from "@/components/verified-badge";
import { mapListing } from "@/lib/property";
import { PropertyCard } from "@/components/property-card";
import { ReportButton } from "@/components/report-button";
import { NotMeButton } from "@/components/not-me-button";
import { getOwnerConfirmPublic } from "@/lib/owner-confirm";
import { img } from "@/lib/img";
import { getSession } from "@/lib/session";
import { MediaGallery } from "@/components/pro-page/media-gallery";
import { ListingTabs } from "@/components/pro-page/listing-tabs";
import { ContactForm } from "@/components/pro-page/contact-card";
import { VideoPlayer } from "@/components/pro-page/video-player";
import { waHref, waMessage } from "@/lib/whatsapp";
import { SiteIcon } from "@/components/site-icon";
import { ProViewBeacon } from "@/components/stats-beacons";
import { atPlaces, proLinks, proStatCards, proSummary } from "@/lib/pro-summary";
import { getSeoLinks } from "@/lib/seo";
import { RelatedSearches } from "@/components/related-searches";
import { AboutText } from "@/components/pro-page/about-text";
import { ShareProfile } from "@/components/pro-page/share-profile";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { username: string } }): Promise<Metadata> {
  const p = await getPro(params.username);
  if (!p) return { title: "Profil" };
  const r = await getProReviews(p.username);
  const rating = r?.aggregates.nb_avis && r.aggregates.assez_d_avis ? `Note ${r.aggregates.note_globale.toLocaleString("fr-FR")}/5 (${r.aggregates.nb_avis} avis).` : null;
  const label = p.profile?.title || accountLabel(p, roleNames(await getSiteSettings()));
  // Lieux et biens lus dans ses annonces quand le profil ne les dit pas.
  const { title, description } = proSummary({
    name: p.name, label, areas: p.serviceAreas, listings: p.listings, rating, closed: p.stats?.closedTotal,
    total: Math.max((p.stats?.activeSale ?? 0) + (p.stats?.activeRent ?? 0), p.listings.length),
  });
  // Profil sans annonce en ligne ni avis : visible, mais hors de Google (page trop pauvre).
  const empty = !(p.stats?.activeSale || p.stats?.activeRent || p.listings.length) && !r?.aggregates.nb_avis;
  return {
    title, description, alternates: { canonical: `/pro/${p.canonical || p.username}` },
    robots: empty ? { index: false, follow: true } : undefined,
    openGraph: { title: p.name, description },
    twitter: { card: "summary_large_image" },
  };
}

function Fact({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-3 text-center">
      <p className="font-display text-xl font-extrabold text-ink">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

function Section({ id, title, children, aside }: { id?: string; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-slate-200 py-10 first:border-t-0 first:pt-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function ClosedCard({ d }: { d: ProClosedDeal }) {
  const sold = d.status === "SOLD" || d.transaction === "sale";
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="relative aspect-[4/3] bg-slate-100">
        {d.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img(d.photo, 480)} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : null}
        <span className={"absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold text-white shadow " + (sold ? "bg-rose-600" : "bg-violet-600")}>{sold ? "Vendu" : "Loué"}</span>
        {(d.photos?.length ?? 0) > 1 ? <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">{d.photos!.length} photos</span> : null}
      </div>
      <div className="p-4">
        <p className="font-display text-lg font-extrabold text-ink">{d.price ? <>{formatXOF(d.price)}{sold ? "" : <span className="text-sm font-semibold text-muted"> /mois</span>}</> : sold ? "Vendu" : "Loué"}</p>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">{d.title}</p>
        <p className="mt-1 text-xs text-muted">{d.place}{d.place ? " · " : ""}{new Date(d.date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}{d.shared ? " · en collaboration" : ""}</p>
        {d.confirmed ? <p className="mt-1 text-xs font-semibold text-emerald-700">✓ Confirmée par le client</p> : null}
      </div>
    </article>
  );
}

export default async function ProPage({ params }: { params: { username: string } }) {
  // Avis et liens partent en même temps que le profil (même réponse, gardée en mémoire, reprise plus bas).
  void getProReviews(params.username); void getSeoLinks(true);
  const p = await getPro(params.username);
  if (!p) notFound();
  // Agent repris de moboo.ci qui a depuis créé son compte : une seule fiche.
  if (p.canonical && p.canonical !== p.username) permanentRedirect(`/pro/${p.canonical}`);
  const [reviews, settings, ownerConfirm, seoLinks] = await Promise.all([getProReviews(p.username), getSiteSettings(), getOwnerConfirmPublic(p.legacy ? null : p.username), getSeoLinks(true)]);
  const agg = reviews?.enabled && reviews.aggregates.nb_avis && reviews.aggregates.assez_d_avis ? reviews.aggregates : null;
  const zones = p.serviceAreas ?? [];
  const names = roleNames(settings);
  const prof = p.profile;
  const stats = p.stats;
  // Total réel des annonces en ligne : la page n’en charge qu’une partie (60 au plus).
  const onlineTotal = Math.max((stats?.activeSale ?? 0) + (stats?.activeRent ?? 0), p.listings.length);
  const cards = proStatCards(stats);
  const isAgency = p.accountType === "entreprise";
  const title = prof?.title || p.position || accountLabel(p, names);
  const summary = proSummary({ name: p.name, label: title, areas: zones, listings: p.listings, total: onlineTotal });
  // Zone du fil d'Ariane : celle qu'il a saisie, sinon la commune où il a le plus d'annonces.
  const crumbZone = zones[0] || summary.places[0]?.name || null;
  const searches = proLinks(p.listings, seoLinks);
  const first = p.firstName || p.name.split(" ")[0];
  // Message WhatsApp : back-office → Détails de la propriété → Messages WhatsApp (agent ou agence).
  const waLink = waHref(p.whatsapp, waMessage(isAgency ? settings.listing.waAgency : settings.listing.waAgent, {
    prenom: first, nom: p.name, lien: `${(settings.listing.waLinkBase || SITE_URL).replace(/\/+$/, "")}/pro/${p.username}`,
  }));
  const socials = [
    { k: "website", l: "Site web", v: p.website }, { k: "facebook", l: "Facebook", v: p.facebook },
    { k: "instagram", l: "Instagram", v: p.instagram }, { k: "tiktok", l: "TikTok", v: p.tiktok },
    { k: "linkedin", l: "LinkedIn", v: p.linkedin },
  ].filter((s) => s.v);
  const sale = p.listings.filter((l) => l.transaction === "sale");
  const rent = p.listings.filter((l) => l.transaction !== "sale");
  const closed = p.closed ?? [];
  const media = prof?.media ?? [];
  const me = getSession();
  const memberYear = new Date(p.memberSince).getFullYear();

  const grid = (items: typeof p.listings) => (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((l) => <PropertyCard key={l.id} p={mapListing(l)} />)}</div>
  );

  const sameAs = socials.map((s) => s.v!).filter((v) => /^https?:\/\//i.test(v));
  const jsonLd = {
    "@context": "https://schema.org", "@type": isAgency ? "RealEstateAgent" : ["RealEstateAgent", "Person"], name: p.name,
    // Présentation et réseaux du pro, tels qu'il les a saisis (liens complets seulement).
    description: p.bio?.trim() || summary.about || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    jobTitle: isAgency ? undefined : title, image: p.avatarUrl || undefined, telephone: p.phone || undefined, url: `https://moboo.ci/pro/${p.username}`,
    worksFor: p.agency ? { "@type": "RealEstateAgent", name: p.agency.name } : undefined,
    knowsLanguage: prof?.languages?.length ? prof.languages : undefined,
    areaServed: zones.length || summary.places.length ? (zones.length ? zones : summary.places.map((x) => x.name)).map((z) => ({ "@type": "Place", name: z })) : undefined,
    address: p.commune || p.city ? { "@type": "PostalAddress", addressLocality: p.commune || p.city, addressCountry: "CI" } : undefined,
    aggregateRating: agg ? { "@type": "AggregateRating", ratingValue: agg.note_globale, reviewCount: agg.nb_avis, bestRating: 5 } : undefined,
  };

  return (
    <div className="bg-white pb-24 lg:pb-0">
      <ProViewBeacon username={p.username} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd([
        { label: "Agents et agences", href: "/agents-immobiliers" },
        ...(crumbZone ? [{ label: crumbZone, href: `/agents-immobiliers/${slugZone(crumbZone)}` }] : []),
        { label: p.name, href: `/pro/${p.username}` },
      ])) }} />
      {/* Bandeau : image de couverture choisie par le pro, sinon dégradé de marque. */}
      <div className="relative h-40 overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900 sm:h-56">
        {prof?.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img(prof.coverUrl, 1600)} alt="" className="h-full w-full object-cover" />
        ) : <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white_0,transparent_40%),radial-gradient(circle_at_80%_60%,white_0,transparent_35%)]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>

      <div className="container-page">
        <nav className="hidden pt-4 text-sm text-muted lg:block lg:pl-[392px]" aria-label="Fil d’Ariane">
          <Link href="/agents-immobiliers" className="hover:text-ink hover:underline">Agents et agences</Link>
          {crumbZone ? <>{" › "}<Link href={`/agents-immobiliers/${slugZone(crumbZone)}`} className="hover:text-ink hover:underline">{crumbZone}</Link></> : null}
          {" › "}<span className="text-ink">{p.name}</span>
        </nav>

        <div className="lg:grid lg:grid-cols-[360px_1fr] lg:gap-8">
          {/* ─── Colonne profil (sticky, façon Zillow) ─── */}
          <aside className="-mt-24 lg:-mt-32">
            <div className="lg:sticky lg:top-20">
              <div className="rounded-3xl bg-white p-6 shadow-[0_6px_30px_rgba(15,23,42,0.12)] ring-1 ring-slate-100">
                <div className="flex flex-col items-center text-center">
                  <div className="relative">
                    {p.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img(p.avatarUrl, 320)} alt={p.name} className={"h-32 w-32 object-cover shadow-md ring-4 ring-white " + (isAgency ? "rounded-3xl" : "rounded-full")} />
                    ) : (
                      <span className={"grid h-32 w-32 place-items-center bg-brand-800 font-display text-5xl font-extrabold text-white ring-4 ring-white " + (isAgency ? "rounded-3xl" : "rounded-full")}>{p.name.charAt(0).toUpperCase()}</span>
                    )}
                    {p.verified || p.businessVerified ? (
                      <span className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-emerald-500 text-white ring-4 ring-white" title="Profil vérifié par Moboo">
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden><path d="m5 12 5 5 9-10" /></svg>
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-4 font-display text-2xl font-extrabold leading-tight text-ink">{p.name}</h1>
                  <p className="mt-1 text-sm font-semibold text-slate-600">{title}</p>
                  {p.agency ? (
                    <Link href={p.agency.username ? `/pro/${p.agency.username}` : "#"} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                      {p.agency.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img(p.agency.avatarUrl, 64)} alt="" className="h-5 w-5 rounded object-cover" />
                      ) : null}
                      {settings.general.memberOfLabel || "Membre de"} {p.agency.name}
                    </Link>
                  ) : p.company ? <p className="mt-1 text-sm text-muted">{p.company}</p> : null}
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {p.verified ? <VerifiedBadge /> : null}
                    {ownerConfirm.confirmed ? <VerifiedBadge kind="owner" /> : null}
                    {p.businessVerified ? <VerifiedBadge kind="business" /> : null}
                  </div>
                  {agg ? (
                    <a href="#avis" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline">
                      <Stars value={agg.note_globale} /> {agg.note_globale.toLocaleString("fr-FR")} <span className="font-normal text-muted">({agg.nb_avis} avis)</span>
                    </a>
                  ) : null}
                  {prof?.tagline ? <p className="mt-3 text-sm italic text-slate-600">« {prof.tagline} »</p> : null}
                </div>

                <div className={"mt-5 grid gap-2 " + (stats?.closedLast12 && onlineTotal ? "grid-cols-3" : stats?.closedLast12 || onlineTotal ? "grid-cols-2" : "grid-cols-1")}>
                  <Fact value={prof?.experienceYears != null ? `${prof.experienceYears} an${prof.experienceYears > 1 ? "s" : ""}` : `${new Date().getFullYear() - memberYear || "<1"} an${new Date().getFullYear() - memberYear > 1 ? "s" : ""}`} label={prof?.experienceYears != null ? "Expérience" : "Sur Moboo"} />
                  {stats?.closedLast12 ? <Fact value={stats.closedLast12} label={stats.closedLast12 > 1 ? "Transactions 12 mois" : "Transaction 12 mois"} /> : null}
                  {onlineTotal ? <Fact value={onlineTotal} label={onlineTotal > 1 ? "Annonces" : "Annonce"} /> : null}
                </div>

                {prof?.licenseNumber ? (
                  <div className="mt-3 flex items-center justify-between rounded-2xl border border-dashed border-slate-300 px-4 py-2.5 text-sm">
                    <span className="text-muted">Référence de l’agent</span>
                    <span className="font-mono font-bold text-ink">{prof.licenseNumber}</span>
                  </div>
                ) : null}

                <div className="mt-4 grid grid-cols-2 gap-2">
                  {p.phone ? <ContactLink proUsername={p.username} channel="call" href={`tel:${p.phone}`} className="flex items-center justify-center gap-2 rounded-xl border border-ink py-2.5 text-sm font-bold text-ink transition hover:bg-slate-50"><SiteIcon value="📞" size={16} className="mr-1 inline-block align-[-3px]" />Appeler</ContactLink> : null}
                  {waLink ? <ContactLink proUsername={p.username} channel="whatsapp" href={waLink} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-bold text-white transition hover:brightness-105">WhatsApp</ContactLink> : null}
                </div>
                <ShareProfile username={p.username} name={p.name} base={SITE_URL} mine={!!me?.username && me.username === p.username}
                  listings={onlineTotal} rating={agg ? { note: agg.note_globale, count: agg.nb_avis } : null} />

                <div id="contact" className="mt-5 hidden scroll-mt-24 border-t border-slate-100 pt-5 lg:block">
                  <p className="mb-3 font-display text-base font-bold text-ink">{isAgency ? "Contacter l’agence" : `Contacter ${first}`}</p>
                  <ContactForm username={p.username} firstName={isAgency ? p.name : first} defaults={me ? { name: [me.firstName, me.lastName].filter(Boolean).join(" "), phone: me.phone } : undefined} />
                </div>
              </div>

              {(prof?.languages?.length || zones.length) ? (
                <div className="mt-4 hidden space-y-3 rounded-3xl border border-slate-200 p-5 text-sm lg:block">
                  {prof?.languages?.length ? <p><span className="font-semibold text-ink">Langues : </span><span className="text-slate-600">{prof.languages.join(", ")}</span></p> : null}
                  {zones.length ? <p><span className="font-semibold text-ink">Zones : </span><span className="text-slate-600">{zones.slice(0, 6).join(", ")}{zones.length > 6 ? "…" : ""}</span></p> : null}
                </div>
              ) : null}
            </div>
          </aside>

          {/* ─── Contenu ─── */}
          <main className="min-w-0 pt-8 lg:pt-6">
            {media.length ? (
              <section className="pb-10">
                <MediaGallery media={media} name={p.name} />
              </section>
            ) : null}

            {/* Seulement les chiffres connus : jamais de case à zéro ou « — ». */}
            {cards.length ? (
              <section className="pb-10">
                <div className="flex flex-wrap gap-3">
                  {cards.map((x) => (
                    <div key={x.label} className="min-w-[45%] flex-1 rounded-2xl border border-slate-200 p-4 md:min-w-0">
                      <p className="font-display text-2xl font-extrabold text-ink">{x.value}</p>
                      <p className="mt-1 text-sm font-semibold text-ink">{x.label}</p>
                      <p className="text-xs text-muted">{x.hint}</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {media.some((m) => m.type === "video") ? (
              <Section id="videos" title={media.filter((m) => m.type === "video").length > 1 ? "Vidéos" : "Vidéo de présentation"}>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {media.filter((m) => m.type === "video").map((m) => <VideoPlayer key={m.id} provider={m.provider} url={m.url} thumb={m.thumb} caption={m.caption} />)}
                </div>
              </Section>
            ) : null}

            {p.bio?.trim() || prof?.specialties?.length || summary.about ? (
              <Section id="a-propos" title={`À propos de ${isAgency ? p.name : first}`}>
                {/* La présentation écrite par le pro d'abord ; la phrase tirée de ses annonces ensuite. */}
                {p.bio?.trim() ? <AboutText text={p.bio.trim()} /> : null}
                {summary.about ? <AboutText text={summary.about} className={p.bio?.trim() ? "mt-4" : ""} /> : null}
                {prof?.specialties?.length ? (
                  <div className="mt-6">
                    <p className="mb-2 text-sm font-semibold text-ink">Spécialités</p>
                    <ul className="flex flex-wrap gap-2">{prof.specialties.map((s) => <li key={s} className="rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-slate-700">{s}</li>)}</ul>
                  </div>
                ) : null}
              </Section>
            ) : null}

            <Section id="annonces" title={`${closed.length ? "Annonces et transactions" : "Annonces"} de ${p.name}${summary.places.length ? ` ${atPlaces(summary.places.slice(0, 3).map((x) => x.name))}` : ""}`}>
              <ListingTabs tabs={[
                { key: "sale", label: "À vendre", count: Math.max(stats?.activeSale ?? 0, sale.length), content: grid(sale) },
                { key: "rent", label: "À louer", count: Math.max(stats?.activeRent ?? 0, rent.length), content: grid(rent) },
                { key: "closed", label: "Vendus et loués", count: closed.length, content: <><p className="mb-4 text-xs text-muted">Affaires déclarées par le professionnel.{closed.some((c) => c.confirmed) ? " « Confirmée par le client » : le client l’a indiqué en donnant son avis." : ""}</p><div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{closed.map((d) => <ClosedCard key={d.id} d={d} />)}</div></> },
              ]} />
            </Section>

            {p.team?.length ? (
              <Section id="equipe" title={`${settings.general.teamTitle || "L’équipe"} (${p.team.length})`}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {p.team.map((t, i) => {
                    const body = (
                      <>
                      {t.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img(t.avatarUrl, 200)} alt="" className="mx-auto h-20 w-20 rounded-full object-cover" />
                      ) : <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-100 font-display text-2xl font-bold text-brand-800">{t.name.charAt(0)}</span>}
                      <p className="mt-3 font-semibold text-ink group-hover:underline">{t.name}</p>
                      <p className="text-xs text-muted">{t.title || "Agent immobilier"}{t.verified ? " · ✓ vérifié" : ""}</p>
                      {t.phone ? <p className="mt-1 text-xs font-semibold text-brand-700">{t.phone}</p> : null}
                      </>
                    );
                    return t.username
                      ? <Link key={t.username} href={`/pro/${t.username}`} className="group rounded-2xl border border-slate-200 p-4 text-center transition hover:shadow-card">{body}</Link>
                      : <div key={`m${i}`} className="rounded-2xl border border-slate-200 p-4 text-center">{body}</div>;
                  })}
                </div>
              </Section>
            ) : null}

            {zones.length ? (
              <Section title="Zones d’intervention">
                <ul className="flex flex-wrap gap-2">
                  {zones.map((z) => <li key={z}><Link href={`/agents-immobiliers/${slugZone(z)}`} className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-ink transition hover:border-ink hover:bg-slate-50"><SiteIcon value="📍" size={16} className="mr-1 inline-block align-[-3px]" />{z}</Link></li>)}
                </ul>
              </Section>
            ) : null}

            {/* Mobile : formulaire après le contenu (la carte reste compacte en haut). */}
            <section id="contact-mobile" className="scroll-mt-20 border-t border-slate-200 py-10 lg:hidden">
              <h2 className="mb-4 font-display text-2xl font-extrabold text-ink">{isAgency ? "Contacter l’agence" : `Contacter ${first}`}</h2>
              <ContactForm username={p.username} firstName={isAgency ? p.name : first} defaults={me ? { name: [me.firstName, me.lastName].filter(Boolean).join(" "), phone: me.phone } : undefined} />
            </section>

            <section id="avis" className="scroll-mt-24 border-t border-slate-200 py-10">
              <div className="max-w-3xl"><ProReviewsSection refId={p.username} path={`/pro/${p.username}`} name={p.name} /></div>
            </section>

            <Section title="Informations professionnelles">
              <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                {[
                  ["Référence de l’agent", prof?.licenseNumber],
                  [isAgency ? "Agence" : "Agence de rattachement", isAgency ? p.name : p.agency?.name || p.company],
                  ["Adresse du bureau", prof?.officeAddress],
                  ["En activité depuis", prof?.experienceSince ? String(prof.experienceSince) : null],
                  ["Langues", prof?.languages?.join(", ")],
                  ["Membre Moboo depuis", p.legacy ? null : String(memberYear)],
                  ["Localisation", [p.commune, p.city].filter(Boolean).join(", ")],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k as string} className="border-b border-slate-100 pb-3"><dt className="text-muted">{k}</dt><dd className="mt-0.5 font-semibold text-ink">{v}</dd></div>
                ))}
              </dl>
              {socials.length ? (
                <div className="mt-6 flex flex-wrap gap-2">
                  {socials.map((s) => <a key={s.k} href={s.v!} target="_blank" rel="noopener noreferrer nofollow" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50">{s.l} ↗</a>)}
                </div>
              ) : null}
              {(settings.moderation.reportsEnabled && !p.legacy) || ownerConfirm.publicButton ? (
                <div className="mt-8 flex flex-col items-start gap-1.5">
                  {settings.moderation.reportsEnabled && !p.legacy ? <ReportButton targetType="account" targetId={p.username} /> : null}
                  {ownerConfirm.publicButton ? <NotMeButton targetType={p.legacy ? "agent" : "account"} targetId={p.username} small /> : null}
                </div>
              ) : null}
            </Section>
            <div className="pb-12"><RelatedSearches links={searches} /></div>
          </main>
        </div>
      </div>

      {/* Barre de contact mobile (façon Airbnb). */}
      <div className="fixed inset-x-0 z-40 flex items-center gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden" style={{ bottom: "var(--mobile-tabbar-h, 0px)" }}>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-ink">{p.name}</p><p className="truncate text-xs text-muted">{title}</p></div>
        {waLink ? <ContactLink proUsername={p.username} channel="whatsapp" href={waLink} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white">WhatsApp</ContactLink> : null}
        <a href="#contact-mobile" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white">Contacter</a>
      </div>
    </div>
  );
}
