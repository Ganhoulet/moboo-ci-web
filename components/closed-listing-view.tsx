import Link from "next/link";
import { listListings } from "@/lib/api";
import { closedText, wordsOf, type ClosedListing } from "@/lib/closed-listing";
import { img } from "@/lib/img";
import { listingZones, relatedPages } from "@/lib/listing-links";
import { mapListing } from "@/lib/property";
import { getSeoLinks } from "@/lib/seo";
import { getTaxonomies, typeLabel } from "@/lib/taxonomies";
import { PropertyCard } from "@/components/property-card";
import { RelatedSearches } from "@/components/related-searches";
import type { ListingItem } from "@/lib/types";

/** Page d'une annonce louée, vendue ou retirée : biens proches encore disponibles, au lieu d'une page introuvable. */
export async function ClosedListingView({ l, param }: { l: ClosedListing; param: string }) {
  const words = l.title || wordsOf(param);
  const [tax, links] = await Promise.all([getTaxonomies(), getSeoLinks(true)]);
  const where = { transaction: l.transaction, furnished: l.listingKind === "furnished", propertyType: l.propertyType, title: words, quartier: l.quartier, commune: l.commune, city: l.city };
  const related = relatedPages(where, links);
  // Du plus proche au plus large : même quartier et même type, puis la ville, puis tout le pays.
  const names = new Map(links.flatMap((x) => (x.genMeta?.zone && x.genMeta.zoneName ? [[x.genMeta.zone, x.genMeta.zoneName] as const] : [])));
  const zones = listingZones(where, new Set(names.keys())).filter((z) => z !== "cote-divoire" && z !== "abidjan").slice(0, 2).map((z) => names.get(z)!);
  const place = l.quartier || l.commune || zones[0] || l.city || "";
  const t = closedText(l, typeLabel(tax, l.propertyType), place);
  const base = { transaction: l.transaction, perPage: 8 };
  const tries = [...zones.map((q) => ({ ...base, propertyType: l.propertyType, q })), ...(l.city ? [{ ...base, propertyType: l.propertyType, city: l.city }] : []), { ...base, propertyType: l.propertyType }, base];
  const found = await Promise.all(tries.map((x) => listListings(x).then((r) => r.items).catch(() => [] as ListingItem[])));
  // Prix de saisie (« 5 FCFA ») écartés.
  const seen = new Set<string>();
  const items = found.flat().filter((x) => x.price >= 1000 && !seen.has(x.id) && seen.add(x.id)).slice(0, 8);

  return (
    <div className="container-page py-8 sm:py-12">
      <section className="flex flex-col gap-5 rounded-3xl bg-white p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        {l.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img(l.photo, 640)} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover opacity-80 sm:w-64" />
        ) : null}
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">{t.badge}</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-3xl">{t.heading}</h1>
          {l.title && place ? <p className="mt-1 text-sm text-muted">{place}</p> : null}
          <p className="mt-3 text-slate-700">{t.text}{items.length ? " Voici des biens proches, encore disponibles." : ""}</p>
          {related.crumb ? <Link href={related.crumb.href} className="btn-primary mt-4 inline-flex bg-accent-600 hover:bg-accent-700">{related.crumb.label}</Link> : null}
        </div>
      </section>
      {items.length ? (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">Encore disponibles</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((x) => <PropertyCard key={x.id} p={mapListing(x)} />)}</div>
        </section>
      ) : null}
      <RelatedSearches links={related.links} />
    </div>
  );
}
