import Link from "next/link";
import { img } from "@/lib/img";
import { Stars } from "@/components/reviews";
import { VerifiedBadge } from "@/components/verified-badge";
import { searchPros, getZones, slugZone, type DirectoryPro, type DirectoryQuery, type ZoneSummary } from "@/lib/pro-reviews";
import { absUrl, breadcrumbLd, ldJson } from "@/lib/structured-data";
import { atPlaces } from "@/lib/pro-summary";
import { zonePages } from "@/lib/quarter-links";
import { getSeoLinks } from "@/lib/seo";
import { waHref } from "@/lib/whatsapp";
import { ContactLink } from "@/components/contact-link";
import { SiteIcon } from "@/components/site-icon";

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

const SORTS = [
  { v: "", l: "Recommandés" }, { v: "rating", l: "Mieux notés" }, { v: "reviews", l: "Plus d’avis" },
  { v: "listings", l: "Plus d’annonces" }, { v: "name", l: "Nom (A → Z)" },
];

function href(base: string, q: DirectoryQuery, patch: Partial<DirectoryQuery>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...q, ...patch })) if (v !== undefined && v !== null && String(v) !== "" && k !== "zone") p.set(k, String(v));
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

function ProCard({ p }: { p: DirectoryPro }) {
  const waLink = waHref(p.whatsapp, "Bonjour, je vous ai trouvé sur Moboo.ci.");
  return (
    <li className="flex min-w-0 flex-col rounded-2xl bg-white p-5 shadow-card transition hover:shadow-lg">
      <div className="flex gap-4">
        <Link href={p.href} className="shrink-0">
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img(p.photo, 160)} alt="" loading="lazy" className={`h-20 w-20 object-cover ${p.kind === "agence" ? "rounded-xl" : "rounded-full"}`} />
          ) : (
            <span className={`grid h-20 w-20 place-items-center bg-brand-800 font-display text-2xl font-bold text-white ${p.kind === "agence" ? "rounded-xl" : "rounded-full"}`}>{p.name.charAt(0).toUpperCase()}</span>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{p.kind === "agence" ? "Agence immobilière" : "Agent immobilier"}</p>
          <Link href={p.href} className="mt-0.5 flex flex-wrap items-center gap-1.5 font-display text-lg font-bold leading-tight text-ink hover:text-brand-800">
            <span className="max-w-full truncate">{p.name}</span>
            {p.businessVerified ? <VerifiedBadge kind="business" /> : p.verified ? <VerifiedBadge /> : null}
          </Link>
          {p.company ? <p className="truncate text-sm text-muted">{p.company}</p> : null}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
            {p.reviews && p.ratingShown === false ? <span className="text-muted">{p.reviews} avis</span> : p.reviews ? (<><Stars value={p.rating} size={14} /><strong className="text-ink">{p.rating.toLocaleString("fr-FR")}</strong><span className="text-muted">({p.reviews} avis)</span></>) : null}
          </div>
        </div>
      </div>
      {/* Seulement ce qui existe : pas de « 0 » ni de « — ». */}
      {p.listings || p.recommend !== null ? <dl className="mt-4 grid auto-cols-fr grid-flow-col gap-2 text-center">
        {p.listings ? <div className="rounded-xl bg-slate-50 px-2 py-2"><dt className="text-[11px] text-muted">Annonces en ligne</dt><dd className="font-display text-lg font-bold text-ink">{p.listings}</dd></div> : null}
        {p.recommend !== null ? <div className="rounded-xl bg-slate-50 px-2 py-2"><dt className="text-[11px] text-muted">Recommandent</dt><dd className="font-display text-lg font-bold text-emerald-700">{p.recommend} %</dd></div> : null}
      </dl> : null}
      {p.zones.length ? (
        <p className="mt-3 line-clamp-2 text-sm text-slate-600"><SiteIcon value="📍" size={16} className="mr-1 inline-block align-[-3px]" />{p.zones.slice(0, 5).join(" · ")}{p.zones.length > 5 ? ` +${p.zones.length - 5}` : ""}</p>
      ) : null}
      <div className="mt-auto flex gap-2 pt-4">
        <Link href={p.href} className="btn-primary flex-1 bg-brand-800 py-2 text-center text-sm hover:bg-brand-900">Voir le profil</Link>
        {waLink ? <ContactLink proUsername={p.ref} channel="whatsapp" href={waLink} target="_blank" rel="noopener noreferrer nofollow" className="btn-primary bg-[#25D366] px-4 py-2 text-sm text-white hover:opacity-90" aria-label={`WhatsApp ${p.name}`}>WhatsApp</ContactLink> : null}
      </div>
    </li>
  );
}

/** Liste des professionnels de la page, pour Google : nom, page, note certifiée quand elle existe. */
const prosLd = (items: DirectoryPro[]) => ({
  "@context": "https://schema.org", "@type": "ItemList",
  itemListElement: items.map((p, i) => ({
    "@type": "ListItem", position: i + 1,
    item: {
      "@type": "RealEstateAgent", name: p.name, url: absUrl(p.href), ...(p.photo ? { image: p.photo } : {}),
      ...(p.zones.length ? { areaServed: p.zones.slice(0, 5) } : {}),
      ...(p.reviews && p.rating && p.ratingShown !== false ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviews, bestRating: 5, worstRating: 1 } } : {}),
    },
  })),
});

/**
 * Annuaire des agents et agences (façon Zillow « Trouver un agent ») :
 * recherche par zone d'intervention, nom, type ; notes des avis certifiés.
 */
export async function DirectoryView({ base, query, zoneLabel, summary }: { base: string; query: DirectoryQuery; zoneLabel?: string | null; summary?: ZoneSummary | null }) {
  const [res, zones] = await Promise.all([searchPros(query), getZones()]);
  const place = zoneLabel || null;
  // Pages de recherche de la même zone (appartements à louer, terrains à vendre…), les plus fournies d'abord.
  const goods = place ? zonePages(await getSeoLinks(true), slugZone(place)) : [];
  const crumbs = [{ label: "Accueil", href: "/" }, { label: "Agents immobiliers", href: "/agents-immobiliers" }, ...(place ? [{ label: place, href: base }] : [])];
  // Introduction propre à la zone (chiffres Moboo), rendue côté serveur : visible sans JavaScript.
  const intro = summary?.intro?.length ? summary.intro : null;
  const facts = summary ? [
    summary.pros?.pros ? { k: "Professionnels", v: `${summary.pros.agents} agent${summary.pros.agents > 1 ? "s" : ""} · ${summary.pros.agences} agence${summary.pros.agences > 1 ? "s" : ""}` } : null,
    summary.pros?.reviews && summary.pros.rating ? { k: "Avis certifiés", v: `${String(summary.pros.rating).replace(".", ",")}/5 · ${summary.pros.reviews} avis` } : null,
    summary.rent.median ? { k: "Loyer médian", v: `${fcfa(summary.rent.median)} / mois` } : null,
    summary.rent.p25 && summary.rent.p75 && summary.rent.p25 < summary.rent.p75 ? { k: "La moitié des loyers entre", v: `${fcfa(summary.rent.p25)} et ${fcfa(summary.rent.p75)}` } : null,
    summary.sale.median ? { k: "Prix de vente médian", v: fcfa(summary.sale.median) } : null,
  ].filter(Boolean) as { k: string; v: string }[] : [];
  const type = query.type === "agent" || query.type === "agence" ? query.type : "";
  const page = Number(query.page) || 1;

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd(crumbs)) }} />
      {res.items.length ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(prosLd(res.items)) }} /> : null}
      <div className="bg-gradient-to-br from-brand-800 to-brand-900 text-white">
        <div className="container-page py-10 sm:py-14">
          <nav className="text-sm text-white/70" aria-label="Fil d’Ariane">
            <Link href="/" className="hover:underline">Accueil</Link> › <Link href="/agents-immobiliers" className="hover:underline">Agents immobiliers</Link>{place ? <> › <span className="text-white">{place}</span></> : null}
          </nav>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold sm:text-4xl">
            {place ? `Agences immobilières et agents ${atPlaces([place])}` : "Trouvez une agence immobilière ou un agent près de chez vous"}
          </h1>
          {intro ? (
            <div className="mt-2 max-w-3xl space-y-2 text-white/85">{intro.slice(0, 2).map((t) => <p key={t}>{t}</p>)}</div>
          ) : (
            <p className="mt-2 max-w-2xl text-white/80">
              Comparez les agents et agences de Côte d’Ivoire selon leur zone d’intervention, leurs avis certifiés et leurs annonces en ligne. Les avis viennent de vrais clients qui les ont contactés via Moboo.
            </p>
          )}
          <form action="/agents-immobiliers" method="get" className="mt-6 grid max-w-4xl gap-2 rounded-2xl bg-white p-2 text-ink shadow-xl sm:grid-cols-[1.3fr_1fr_auto_auto]">
            <label className="flex items-center gap-2 rounded-xl px-3">
              <span aria-hidden="true"><SiteIcon value="📍" size={16} className="mr-1 inline-block align-[-3px]" /></span>
              <input name="zone" list="dir-zones" defaultValue={place ?? query.zone ?? ""} placeholder="Commune, quartier ou ville" className="w-full py-3 outline-none" aria-label="Zone" />
            </label>
            <label className="flex items-center gap-2 rounded-xl px-3 sm:border-l sm:border-slate-200">
              <span aria-hidden="true"><SiteIcon value="🔎" size={16} className="mr-1 inline-block align-[-3px]" /></span>
              <input name="q" defaultValue={query.q ?? ""} placeholder="Nom de l’agent ou de l’agence" className="w-full py-3 outline-none" aria-label="Nom" />
            </label>
            <select name="type" defaultValue={type} className="rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium outline-none" aria-label="Type">
              <option value="">Agents et agences</option>
              <option value="agent">Agents</option>
              <option value="agence">Agences</option>
            </select>
            <button className="btn-primary bg-accent-600 px-6 py-3 hover:bg-accent-700">Rechercher</button>
            <datalist id="dir-zones">{zones.map((z) => <option key={z.slug} value={z.label} />)}</datalist>
          </form>
        </div>
      </div>

      <div className="container-page py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Type de professionnel">
            {[{ v: "", l: "Tous" }, { v: "agent", l: "Agents" }, { v: "agence", l: "Agences" }].map((t) => (
              <Link key={t.v} href={href(base, query, { type: t.v, page: "" })} role="tab" aria-selected={type === t.v}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${type === t.v ? "bg-brand-800 text-white" : "bg-white text-slate-700 shadow-card hover:text-brand-800"}`}>{t.l}</Link>
            ))}
            <Link href={href(base, query, { verified: query.verified === "1" ? "" : "1", page: "" })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${query.verified === "1" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 shadow-card hover:text-brand-800"}`}><SiteIcon value="✓" size={16} className="mr-1 inline-block align-[-3px]" />Vérifiés</Link>
            <Link href={href(base, query, { minRating: query.minRating === "4" ? "" : "4", page: "" })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${query.minRating === "4" ? "bg-amber-500 text-white" : "bg-white text-slate-700 shadow-card hover:text-brand-800"}`}><SiteIcon value="★" size={16} className="mr-1 inline-block align-[-3px]" />4 et plus</Link>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Trier :</span>
            {SORTS.map((s) => (
              <Link key={s.v} href={href(base, query, { sort: s.v, page: "" })} className={(query.sort ?? "") === s.v ? "font-semibold text-brand-800" : "text-slate-600 hover:text-brand-800"}>{s.l}</Link>
            ))}
          </div>
        </div>

        {facts.length ? (
          <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {facts.map((f) => (
              <div key={f.k} className="rounded-2xl bg-white px-4 py-3 shadow-card"><dt className="text-xs text-muted">{f.k}</dt><dd className="mt-0.5 font-display font-bold text-ink">{f.v}</dd></div>
            ))}
          </dl>
        ) : null}

        <p className="mt-5 text-sm text-muted">
          <strong className="text-ink">{res.total}</strong> professionnel{res.total > 1 ? "s" : ""}{place ? ` à ${place}` : ""}
          {" "}({res.counts.agent} agent{res.counts.agent > 1 ? "s" : ""}, {res.counts.agence} agence{res.counts.agence > 1 ? "s" : ""})
        </p>

        {res.items.length ? (
          <ul className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {res.items.map((p) => <ProCard key={p.ref} p={p} />)}
          </ul>
        ) : (
          <div className="mt-6 rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 text-center">
            <p className="font-display text-lg font-bold text-ink">Aucun professionnel trouvé{place ? ` à ${place}` : ""}</p>
            <p className="mt-1 text-sm text-muted">Essayez une commune voisine ou retirez un filtre.</p>
            <Link href="/agents-immobiliers" className="mt-4 inline-block font-semibold text-brand-800 hover:underline">Voir tous les agents</Link>
          </div>
        )}

        {res.pages > 1 ? (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
            {page > 1 ? <Link href={href(base, query, { page: String(page - 1) })} className="btn-ghost text-sm" rel="prev">← Précédent</Link> : null}
            <span className="text-sm text-muted">Page {page} / {res.pages}</span>
            {page < res.pages ? <Link href={href(base, query, { page: String(page + 1) })} className="btn-ghost text-sm" rel="next">Suivant →</Link> : null}
          </nav>
        ) : null}

        {goods.length ? (
          <section className="mt-12">
            <h2 className="font-display text-xl font-bold text-ink">Biens à louer et à vendre {atPlaces([place!])}</h2>
            <p className="mt-1 text-sm text-muted">Les annonces publiées sur Moboo.ci, par type de bien.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {goods.map((g) => (
                <li key={g.href}><Link href={g.href} className="inline-block rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink hover:border-ink">{g.label} <span className="text-muted">({g.count})</span></Link></li>
              ))}
            </ul>
          </section>
        ) : null}

        {summary && ((intro?.length ?? 0) > 2 || summary.hub) ? (
          <section className="mt-12 max-w-3xl">
            <h2 className="font-display text-xl font-bold text-ink">Vivre et investir {atPlaces([summary.zone.name])}</h2>
            {intro && intro.length > 2 ? intro.slice(2).map((t) => <p key={t} className="mt-2 text-slate-700">{t}</p>) : null}
            {summary.hub ? <Link href={summary.hub} className="mt-3 inline-block text-sm font-semibold text-brand-800 hover:underline">Annonces, prix et guide du quartier →</Link> : null}
          </section>
        ) : null}

        {zones.length ? (
          <section className="mt-14">
            <h2 className="font-display text-xl font-bold text-ink">Agences immobilières et agents par zone</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
              {/* Seules les zones assez fournies sont proposées (pas de liens vers des pages maigres). */}
              {zones.filter((z) => z.indexable !== false).slice(0, 48).map((z) => (
                <li key={z.slug}><Link href={`/agents-immobiliers/${z.slug}`} className={`hover:text-brand-800 hover:underline ${slugZone(place ?? "") === z.slug ? "font-semibold text-brand-800" : "text-slate-700"}`}>Agents {atPlaces([z.label])} <span className="text-muted">({z.n})</span></Link></li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-14 grid gap-6 rounded-3xl bg-white p-6 shadow-card sm:p-8 lg:grid-cols-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Comment choisir son agent ?</h2>
            <p className="mt-2 text-sm text-slate-600">Regardez ses zones d’intervention, ses annonces en ligne et surtout ses avis : fiabilité, réactivité, connaissance du secteur et accompagnement jusqu’à la signature.</p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Des avis certifiés</h2>
            <p className="mt-2 text-sm text-slate-600">Seuls les clients qui ont réellement contacté un professionnel via Moboo (demande, visite, message, appel ou WhatsApp) peuvent le noter. La mention « certifié » signale un échange vérifié par Moboo. Mêmes avis sur le site et l’application Moboo.ci.</p>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Vous êtes agent ou agence ?</h2>
            <p className="mt-2 text-sm text-slate-600">Indiquez vos zones dans votre profil pour apparaître ici, et invitez vos clients à vous noter.</p>
            <Link href="/professionnels/agents" className="mt-2 inline-block text-sm font-semibold text-brand-800 hover:underline">Développer mon activité avec Moboo →</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
