import { DEFAULT_SHARE } from "@/lib/share-image";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { fcfa, getLandM2, getPriceCommunes } from "@/lib/prices";
import { landSummary } from "@/lib/land-m2";
import { absUrl, breadcrumbLd, ldJson } from "@/lib/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const d = await getLandM2();
  const title = `Prix du terrain au m² à Abidjan et en Côte d’Ivoire${d ? ` en ${d.year}` : ""}`;
  const description = `Combien coûte le m² ? ${d ? landSummary(d.items) : ""} Prix calculés sur les annonces réelles de Moboo.ci.`.replace(/\s+/g, " ");
  return { title, description, alternates: { canonical: "/prix-au-m2" }, openGraph: { images: [DEFAULT_SHARE], title, description, url: "/prix-au-m2" } };
}

/** « Prix au m² Abidjan » : terrain au m² par commune, lu dans les annonces réelles. */
export default async function LandM2Page() {
  const [d, communes] = await Promise.all([getLandM2(), getPriceCommunes()]);
  // Pas assez d'annonces (ou API indisponible) : la page des prix par commune.
  if (!d?.items.length) redirect("/prix-immobilier");
  const pages = new Set((communes ?? []).map((c) => c.slug));
  const faq = d.items.map((r) => ({
    q: `Quel est le prix du m² de terrain à ${r.zone} ?`,
    a: `Sur Moboo.ci, le prix médian du terrain à ${r.zone} est de ${fcfa(r.median)} le m² ; la moitié des terrains se situent entre ${fcfa(r.p25)} et ${fcfa(r.p75)} le m². Un terrain de 500 m² y coûte donc autour de ${fcfa(r.median * 500)}.`,
  }));
  const ld = [
    breadcrumbLd([{ label: "Accueil", href: "/" }, { label: "Prix de l’immobilier", href: "/prix-immobilier" }, { label: "Prix au m²" }]),
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "Dataset", name: `Prix du terrain au m² en Côte d’Ivoire en ${d.year}`, description: "Prix médian du terrain au m² par commune, calculé sur les annonces réelles publiées sur Moboo.ci.", url: absUrl("/prix-au-m2"), creator: { "@type": "Organization", name: "Moboo.ci", url: absUrl("/") }, temporalCoverage: String(d.year), isAccessibleForFree: true },
  ];
  return (
    <div className="container-page py-8 sm:py-10">
      {ld.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(x) }} />)}
      <nav className="text-sm text-muted" aria-label="Fil d’Ariane"><Link href="/prix-immobilier" className="hover:underline">Prix de l’immobilier</Link> › Prix au m²</nav>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">Prix du terrain au m² à Abidjan et en Côte d’Ivoire en {d.year}</h1>
      <p className="mt-2 max-w-3xl text-muted">{landSummary(d.items)} Ce sont les prix demandés dans les annonces, avant négociation.</p>

      <div className="mt-6 overflow-x-auto rounded-xl bg-white ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-2.5">Commune</th><th className="px-3 py-2.5">Prix médian au m²</th><th className="hidden px-3 py-2.5 sm:table-cell">La moitié des terrains entre</th><th className="px-4 py-2.5 text-right">Annonces</th></tr>
          </thead>
          <tbody>
            {d.items.map((r) => (
              <tr key={r.slug} className="border-t border-slate-100">
                <td className="px-4 py-3 font-semibold text-ink">{pages.has(r.slug) ? <Link href={`/prix-immobilier/${r.slug}`} className="text-brand-700 hover:underline">{r.zone}</Link> : r.zone}</td>
                <td className="px-3 py-3"><strong className="whitespace-nowrap text-ink">{fcfa(r.median)}</strong><span className="block text-xs text-muted sm:hidden">{fcfa(r.p25)} à {fcfa(r.p75)}</span></td>
                <td className="hidden px-3 py-3 text-muted sm:table-cell">{fcfa(r.p25)} et {fcfa(r.p75)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-8 max-w-3xl">
        <h2 className="font-display text-xl font-bold text-ink">Pourquoi le prix au m² change autant</h2>
        <p className="mt-2 text-sm text-slate-700">Dans une même commune, l’écart est grand. Le quartier, l’accès à une voie bitumée, l’eau et l’électricité, la taille de la parcelle et surtout les papiers font varier le prix. Un terrain avec ACD coûte plus cher qu’un terrain avec une simple attestation villageoise, mais il est plus sûr. Vérifiez toujours les documents avant de payer.</p>
      </section>

      <section className="mt-8 rounded-xl bg-white p-5 ring-1 ring-slate-200">
        <h2 className="mb-3 font-display text-xl font-bold text-ink">Questions fréquentes</h2>
        {faq.map((f) => (<div key={f.q} className="mb-3"><h3 className="font-semibold text-ink">{f.q}</h3><p className="text-sm text-muted">{f.a}</p></div>))}
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-5 ring-1 ring-slate-200">
        <p className="max-w-2xl text-sm text-muted">
          <strong className="text-ink">Comment ces prix sont calculés.</strong> Nous prenons le prix au m² écrit dans l’annonce, sinon le prix divisé par la surface. Les annonces sans surface claire ou avec plusieurs lots sont écartées. Une commune apparaît à partir de {d.minSample} annonces. Mise à jour {new Date(d.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/vente/terrain/cote-divoire" className="btn-primary bg-brand-800 hover:bg-brand-900">Voir les terrains à vendre</Link>
          <Link href="/prix-immobilier" className="btn-ghost">Loyers et prix par commune</Link>
        </div>
      </div>
    </div>
  );
}
