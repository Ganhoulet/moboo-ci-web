import Link from "next/link";
import type { RelatedLink } from "@/lib/listing-links";

/** Bas d'une fiche : pages du même type de bien et du même quartier. */
export function RelatedSearches({ links }: { links: RelatedLink[] }) {
  if (links.length < 2) return null;
  return (
    <section className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">Continuer la recherche</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href} className="inline-block rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink hover:border-ink">{l.label}</Link></li>
        ))}
      </ul>
    </section>
  );
}
