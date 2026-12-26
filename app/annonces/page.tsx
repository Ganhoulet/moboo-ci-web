import { DEFAULT_SHARE } from "@/lib/share-image";
import type { Metadata } from "next";
import { ESPACE_FILTERS, espaceFilter, espaceSeo } from "@/lib/espace-types";
import { listEspaces } from "@/lib/api";
import { getSeoLinks, withSeoOverride } from "@/lib/seo";
import { searchSeo } from "@/lib/search-seo";
import Link from "next/link";
import { NearMe } from "@/components/near-me";
import { isOn } from "@/lib/flags";
import {
  listListingsPage,
  residencesPage,
  espacesPage,
  type Transaction,
  type Property,
} from "@/lib/property";
import { ImpressionsBeacon } from "@/components/stats-beacons";
import { ResultsView } from "@/components/results-view";
import { hasMap, layoutFor, zoneSlug } from "@/lib/result-layouts";
import { SortSelect } from "@/components/sort-select";
import { SORTS } from "@/lib/sorts";
import { FilterBar } from "@/components/filter-bar";
import { Pagination } from "@/components/pagination";
import { SaveSearchButton } from "@/components/save-search-button";
import { SearchPillsBar } from "@/components/search-pills-bar";
import { getServiceAdsFeed } from "@/lib/service-ads";
import { listPrograms } from "@/lib/programs";
import { ProgramCard } from "@/components/program-card";
import { getSession } from "@/lib/session";
import { getSiteSettings } from "@/lib/settings";
import { getTaxonomies } from "@/lib/taxonomies";
import { getSponsored, zonesOfQuery } from "@/lib/ads";
import { getCardSignals } from "@/lib/signals";
import { getCampaigns } from "@/lib/marketing";
import { PropertyCard } from "@/components/property-card";
import { SiteBanners } from "@/components/marketing/site-banners";
import { EditablePage } from "@/components/editable-page";

const BASE_METADATA: Metadata = {
  title: "Annonces",
  description: "Tous les biens Moboo.ci : à louer, à vendre, meublés et espaces événementiels.",
};
export async function generateMetadata({ searchParams }: { searchParams: { transaction?: string; espace?: string; q?: string; page?: string } }): Promise<Metadata> {
  if (searchParams.transaction !== "event") {
    const s = searchSeo(searchParams, await getSeoLinks(true));
    const base: Metadata = {
      ...BASE_METADATA,
      ...(s.title ? { title: s.title.includes("|") ? { absolute: s.title } : s.title, openGraph: { images: [DEFAULT_SHARE], title: s.title, ...(s.canonical ? { url: s.canonical } : {}) } } : {}),
      ...(s.description ? { description: s.description } : {}),
      ...(s.noindex ? { robots: { index: false, follow: true } } : { alternates: { canonical: s.canonical! } }),
    };
    // Réglages du back-office : pour la page « Annonces » elle-même.
    return s.canonical === "/annonces" ? withSeoOverride("/annonces", base) : base;
  }
  // Espaces : un titre, une description et une adresse officielle par type (« Coworking à louer… »).
  const t = espaceFilter(searchParams.espace);
  const { title, description } = espaceSeo(t?.v);
  const canonical = `/annonces?transaction=event${t ? `&espace=${t.v}` : ""}`;
  const empty = t ? (await listEspaces({ type: t.v, perPage: 1 })).total === 0 : false;
  return {
    title: { absolute: title }, description,
    openGraph: { images: [DEFAULT_SHARE], title, description, url: canonical },
    // Recherche par mot, pages suivantes ou type encore vide : suivies, mais pas indexées.
    ...(searchParams.q || Number(searchParams.page) > 1 || empty ? { robots: { index: false, follow: true } } : { alternates: { canonical } }),
  };
}

export const dynamic = "force-dynamic";


async function AnnoncesPageContent({
  searchParams,
}: {
  searchParams: {
    transaction?: string;
    lat?: string;
    lng?: string;
    radius?: string;
    q?: string;
    reservable?: string;
    espace?: string;
    priceMin?: string;
    priceMax?: string;
    propertyType?: string;
    page?: string;
    sort?: string;
    agent?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    date?: string;
    days?: string;
    bedrooms?: string;
  };
}) {
  // Back-office → Recherche et résultats : nombre par page, présentation, demi-carte, ordre.
  const settings = await getSiteSettings();
  const cfg = settings.search;
  const PER_PAGE = cfg.perPage;
  const sort = SORTS.some(([k]) => k === searchParams.sort) ? searchParams.sort! : cfg.defaultOrder;
  const reservable = searchParams.reservable === "1";
  // « Biens réservables » : meublés (par défaut) ou espaces, jamais les annonces classiques.
  const active = reservable
    ? (searchParams.transaction === "event" ? "event" : "furnished")
    : ((searchParams.transaction as Transaction | "all") ?? "all");
  const q = (searchParams.q ?? "").trim();
  const priceMin = Number(searchParams.priceMin) > 0 ? Number(searchParams.priceMin) : undefined;
  const priceMax = Number(searchParams.priceMax) > 0 ? Number(searchParams.priceMax) : undefined;
  const propertyType = (searchParams.propertyType ?? "").trim();
  const page = Math.max(1, Number(searchParams.page) || 1);
  // Chambres (barre façon Zillow) : 1, 2, 3 ou 4 et plus.
  const bedrooms = /^[1-4]$/.test(searchParams.bedrooms ?? "") ? Number(searchParams.bedrooms) : undefined;
  const agent = /^\d{1,10}$/.test(searchParams.agent ?? "") ? searchParams.agent : undefined;
  // Recherche par rayon (« Autour de moi ») : centre et rayon en km.
  const nLat = Number(searchParams.lat), nLng = Number(searchParams.lng), nRad = Number(searchParams.radius);
  const near = searchParams.lat && searchParams.lng && Number.isFinite(nLat) && Number.isFinite(nLng)
    ? { lat: nLat, lng: nLng, radius: Math.min(50, Math.max(0.5, nRad > 0 ? nRad : 3)) } : undefined;
  let correctedQuery: string | undefined;

  const isReservableTab = active === "furnished" || active === "event";
  // Espaces : filtre par type (salles de fête, réunion, maquis…), réglé dans Moboo Event.
  const espace = active === "event" ? espaceFilter(searchParams.espace) : undefined;
  // Recherche de disponibilités (barre hybride de l'accueil).
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const guests = Math.max(0, Math.floor(Number(searchParams.guests) || 0)) || undefined;
  const stay = DAY.test(searchParams.checkIn ?? "") && DAY.test(searchParams.checkOut ?? "") && searchParams.checkOut! > searchParams.checkIn!
    ? { checkIn: searchParams.checkIn!, checkOut: searchParams.checkOut!, guests } : { guests };
  const event = DAY.test(searchParams.date ?? "")
    ? { date: searchParams.date!, days: Math.min(30, Math.max(1, Number(searchParams.days) || 1)), guests } : { guests };

  let items: Property[] = [];
  let total = 0;

  if (isReservableTab) {
    // Meublés / espaces = l'inventaire réservable publié depuis Moboo Resi /
    // Moboo Event (feuille de route §4 : Moboo.ci n'en est que la vitrine).
    const res = active === "furnished"
      ? await residencesPage({ q, page, perPage: PER_PAGE, ...stay, priceMax, near })
      : await espacesPage({ q, type: espace?.v, page, perPage: PER_PAGE, ...event, priceMax, near });
    items = res.items;
    total = res.total;
    correctedQuery = res.correctedQuery;
  } else {
    // Tout / à louer / à vendre → pagination + filtres serveur (des milliers de biens).
    const tx = active === "rent" || active === "sale" ? active : undefined;
    const res = await listListingsPage({ transaction: tx, q, priceMin, priceMax, propertyType, bedrooms, page, perPage: PER_PAGE, sort: near && (!searchParams.sort || searchParams.sort === "distance") ? undefined : sort, agent, near });
    items = res.items;
    total = res.total;
    correctedQuery = res.correctedQuery;
  }
  // Modèle d'affichage (back-office → Apparence → Affichage des résultats) :
  // la cible la plus précise d'abord (zone recherchée, agent, autour de moi, onglet).
  const tpl = await layoutFor([
    q ? `zone:${zoneSlug(correctedQuery ?? q)}` : null, agent ? "agent" : null, near ? "search:near" : null,
    `search:${reservable ? "all" : active}`,
  ]);
  // Carte : biens localisés des mêmes filtres (annonces à louer / à vendre ; les
  // meublés et espaces s'affichent sur la carte quand ils sont localisés).
  const halfMap = hasMap(tpl) && !isReservableTab;
  const tx2 = active === "rent" || active === "sale" ? active : undefined;
  const mapItems = halfMap
    ? (await listListingsPage({ transaction: tx2, q, priceMin, priceMax, propertyType, bedrooms, perPage: cfg.mapInitialCount, sort, map: true, listingKind: "classic" })).items
    : [];
  const query = new URLSearchParams(Object.entries({ transaction: tx2, q: q || undefined, priceMin: priceMin ? String(priceMin) : undefined, priceMax: priceMax ? String(priceMax) : undefined, propertyType: propertyType || undefined, bedrooms: bedrooms ? String(bedrooms) : undefined, sort })
    .filter(([, v]) => v) as [string, string][]).toString();

  // Espace annonceur : annonces sponsorisées de la zone (page 1) et bannières ciblées.
  // Centre marketing : un message de conversion réel par carte (réservations, baisse de prix…).
  const cardSignals = await getCardSignals([...items.map((p) => p.id)]);
  items = items.map((p) => (cardSignals[p.id] ? { ...p, signal: cardSignals[p.id] } : p));
  // Programmes neufs mis en avant (recherches « Tout » ou « À vendre ») : ceux de la commune recherchée d'abord.
  const programsFor = async () => {
    if (!(active === "all" || active === "sale") || page !== 1) return [];
    const featured = await listPrograms({ featured: true, limit: 30 });
    const zone = (correctedQuery ?? q).toLowerCase();
    const local = zone ? featured.filter((p) => p.commune && zone.includes(p.commune.toLowerCase())) : [];
    return (local.length ? local : zone ? [] : featured).slice(0, 3);
  };
  const [sponsored, banners, serviceAds, programs] = await Promise.all([
    !isReservableTab && page === 1 && settings.ads?.enabled !== false ? getSponsored({ q: correctedQuery ?? q, transaction: tx2, propertyType }) : Promise.resolve([]),
    q ? getCampaigns("site_banner", zonesOfQuery(correctedQuery ?? q)).then((xs) => xs.filter((c) => c.badge === "Sponsorisé")) : Promise.resolve([]),
    getServiceAdsFeed(correctedQuery ?? q, active !== "all" ? active : undefined),
    programsFor(),
  ]);

  const hasFilters = !!(q || priceMin || priceMax || propertyType || bedrooms || active !== "all");
  const loggedIn = !!getSession();
  const searchCriteria = {
    transaction: active !== "all" ? active : undefined,
    q: q || undefined,
    propertyType: propertyType || undefined,
    priceMin,
    priceMax,
  };
  const rangeFrom = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const rangeTo = Math.min(rangeFrom - 1 + items.length, total);

  const pills = (cfg.resultsBar ?? "pills") === "pills";
  const zillow = halfMap && tpl.view === "zillow" && items.length > 0;
  const types = (await getTaxonomies()).type.map((t) => [t.slug, t.label] as [string, string]);
  const nearOn = !!near || (await isOn("recherche.autour-de-moi"));
  // Titre façon Zillow : « Biens à louer à Cocody », « 832 biens disponibles ».
  const what = reservable ? "Biens réservables" : ({ all: "Annonces", rent: "Biens à louer", sale: "Biens à vendre", furnished: "Meublés à réserver", event: "Espaces à réserver" } as Record<string, string>)[active] ?? "Annonces";
  // Pastilles des types d'espaces : seulement ceux qui ont des espaces publiés, avec leur nombre.
  const espaceChips = active === "event"
    ? (await Promise.all(ESPACE_FILTERS.map(async (t) => ({ ...t, n: (await listEspaces({ type: t.v, perPage: 1 })).total }))))
      .filter((t) => t.n > 0 || t.v === espace?.v)
    : [];
  const what2 = espace ? `${espace.l} à réserver` : what;
  const heading = pills ? `${what2}${q ? ` à ${correctedQuery ?? q}` : ""}` : reservable ? "Biens réservables" : espace ? what2 : "Annonces";

  const titleBlock = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{heading}</h1>
        <p className="text-sm text-muted">
          {pills ? <><strong className="text-ink">{total.toLocaleString("fr-FR")}</strong> bien(s) disponible(s)</> : <>{total.toLocaleString("fr-FR")} bien(s)</>}
          {total > PER_PAGE ? ` · ${rangeFrom}–${rangeTo} affichés` : ""}
          {!pills && q ? ` · « ${correctedQuery ?? q} »` : ""}
          {near ? ` · dans un rayon de ${String(near.radius).replace(".", ",")} km` : ""}
        </p>
        {correctedQuery ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            Résultats pour <strong>« {correctedQuery} »</strong>. Aucune annonce ne correspondait à « {q} ».
          </p>
        ) : null}
        {active === "event" ? (
          <nav aria-label="Types d’espaces" className="mt-3 flex flex-wrap gap-2">
            {[{ v: "", l: "Tous les espaces", n: 0 }, ...espaceChips].map((t) => {
              const on = (espace?.v ?? "") === t.v;
              const qs = new URLSearchParams(Object.entries({ transaction: "event", espace: t.v, q, date: searchParams.date, days: searchParams.days, guests: searchParams.guests, priceMax: priceMax ? String(priceMax) : "" }).filter(([, v]) => v) as [string, string][]);
              return (
                <Link key={t.v || "tous"} href={`/annonces?${qs}`} aria-current={on ? "page" : undefined}
                  className={"rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition " + (on ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-slate-200 hover:ring-slate-400")}>
                  {t.l}{t.n ? <span className="ml-1 opacity-60">{t.n}</span> : null}
                </Link>
              );
            })}
          </nav>
        ) : null}
        {!pills && nearOn ? <div className="mt-3"><NearMe active={!!near} radius={near?.radius ?? 3} /></div> : null}
        {isReservableTab && ("checkIn" in stay || "date" in event || guests) ? (
          <p className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            ✓ Disponibles
            {active === "furnished" && "checkIn" in stay ? ` du ${new Date(stay.checkIn!).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} au ${new Date(stay.checkOut!).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : ""}
            {active === "event" && "date" in event ? ` le ${new Date(event.date!).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}${event.days! > 1 ? ` (${event.days} jours)` : ""}` : ""}
            {guests ? ` · ${guests} ${active === "event" ? "invités" : "voyageur(s)"}` : ""}
            {priceMax ? ` · ≤ ${priceMax.toLocaleString("fr-FR")} FCFA ${active === "event" ? "/ jour" : "/ nuit"}` : ""}
            <Link href="/" className="underline">Modifier</Link>
          </p>
        ) : null}
      </div>
      {!isReservableTab ? <SortSelect value={near && (!searchParams.sort || searchParams.sort === "distance") ? "distance" : sort} near={!!near} /> : null}
    </div>
  );

  const bar = pills ? (
    <SearchPillsBar types={types} active={active} q={q} priceMin={priceMin} priceMax={priceMax} propertyType={propertyType} bedrooms={bedrooms}
      reservable={reservable} near={near ? { radius: near.radius } : null} loggedIn={loggedIn} showNearMe={nearOn} />
  ) : (
    <>
      <FilterBar types={types} active={active} q={q} priceMin={priceMin} priceMax={priceMax} propertyType={propertyType} reservable={reservable} />
      {hasFilters ? <div className="mt-4"><SaveSearchButton params={searchCriteria} loggedIn={loggedIn} /></div> : null}
    </>
  );

  const extras = (
    <>
      {programs.length ? (
        <section className="mt-6" aria-label="Programmes neufs">
          <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Programmes neufs · Sponsorisé</p><Link href="/programmes-neufs" className="text-sm font-semibold text-brand-800">Tous les programmes ›</Link></div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{programs.map((p) => <ProgramCard key={p.id} p={p} sponsored />)}</div>
        </section>
      ) : null}
      {banners.length ? <div className="mt-5"><SiteBanners items={banners} /></div> : null}
      {sponsored.length ? (
        <section className="mt-6 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200" aria-label="Annonces sponsorisées">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Annonces sponsorisées{q ? ` · ${q}` : ""}</p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sponsored.map((p) => <PropertyCard key={p.id} p={p} />)}
          </div>
        </section>
      ) : null}
    </>
  );

  // Bourse des demandes : « Vous ne trouvez pas ? » sous les résultats.
  const askCta = (
    <Link href="/je-cherche" className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100 hover:ring-brand-300">
      <span className="min-w-0 flex-1"><b className="block text-ink">Vous ne trouvez pas ce que vous cherchez ?</b><span className="text-sm text-muted">Décrivez votre recherche : les agents de la commune vous rappellent avec des biens qui correspondent.</span></span>
      <span className="rounded-xl bg-brand-800 px-4 py-2 text-sm font-bold text-white">Déposer ma demande</span>
    </Link>
  );
  const pagination = (
    <Pagination
      page={page}
      perPage={PER_PAGE}
      total={total}
      params={{
        transaction: active !== "all" ? active : undefined,
        q: q || undefined,
        priceMin: priceMin ? String(priceMin) : undefined,
        priceMax: priceMax ? String(priceMax) : undefined,
        propertyType: propertyType || undefined,
        bedrooms: bedrooms ? String(bedrooms) : undefined,
        espace: espace?.v,
        agent,
        lat: near ? searchParams.lat : undefined, lng: near ? searchParams.lng : undefined, radius: near ? String(near.radius) : undefined,
        checkIn: searchParams.checkIn, checkOut: searchParams.checkOut, guests: searchParams.guests,
        date: searchParams.date, days: searchParams.days,
        sort: searchParams.sort || undefined,
      }}
    />
  );

  // Façon Zillow : barre sur toute la largeur, carte collée à gauche, annonces à droite.
  if (zillow) {
    return (
      <div className="w-full">
        <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">{bar}</div>
        <ImpressionsBeacon ids={items.map((p) => p.id)} commune={q || null} />
        <ResultsView items={items} tpl={tpl} mapSettings={settings.maps} mapItems={mapItems} query={query} mapEnabled serviceAds={serviceAds}
          head={<>{titleBlock}{extras}</>} foot={<>{pagination}{askCta}</>} />
      </div>
    );
  }

  return (
    <div className={(halfMap ? "mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-8" : "container-page") + " py-8 sm:py-10"}>
      {pills ? <div className="mb-6">{bar}</div> : null}
      {titleBlock}
      {!pills ? <div className="mt-5">{bar}</div> : null}
      {extras}

      {items.length > 0 ? (
        <>
          <ResultsView items={items} tpl={tpl} mapSettings={settings.maps} mapItems={mapItems} query={query} mapEnabled={hasMap(tpl)} serviceAds={serviceAds} />
          {pagination}
          {askCta}
        </>
      ) : (
        <div className="mx-auto mt-12 max-w-md rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h3 className="font-semibold text-ink">Aucun bien pour ces critères</h3>
          <p className="mt-1 text-sm text-muted">
            {hasFilters
              ? "Élargissez votre recherche ou réinitialisez les filtres."
              : "De nouvelles annonces sont publiées régulièrement — revenez bientôt."}
          </p>
          <Link href="/annonces" className="btn-ghost mt-5">
            Réinitialiser les filtres
          </Link>
          <Link href="/je-cherche" className="btn-primary mt-3 block">Déposer ma demande aux agents</Link>
        </div>
      )}
    </div>
  );
}

/** Page modifiable dans le constructeur (Apparence › Autres pages du site). */
export default async function AnnoncesPage(props: { params: any; searchParams: any }) {
  return <EditablePage slug="site-annonces" apercu={props.searchParams?.apercu} modifier={props.searchParams?.modifier}>{await AnnoncesPageContent(props)}</EditablePage>;
}
