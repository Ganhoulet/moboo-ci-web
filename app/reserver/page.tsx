import { DEFAULT_SHARE } from "@/lib/share-image";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getEspace, getResidence } from "@/lib/api";
import { residencePath } from "@/lib/listing-url";
import { getSeoLinks } from "@/lib/seo";
import { stayPages } from "@/lib/quarter-links";
import { EditablePage } from "@/components/editable-page";

const title = "Réserver un meublé ou une salle en Côte d’Ivoire";
const description = "Réservez en ligne un appartement meublé, une résidence ou une salle d’événement à Abidjan et en Côte d’Ivoire : photos, prix, disponibilités et acompte sécurisé.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/reserver" }, openGraph: { images: [DEFAULT_SHARE], title, description, url: "/reserver" } };

async function ReserverPageContent({
  searchParams,
}: {
  searchParams: { type?: string; id?: string };
}) {
  const { type, id } = searchParams;

  // Un seul formulaire par bien, sur sa fiche : dates libres, formules, prix et conditions à jour.
  if (type === "residence" && id) {
    const r = await getResidence(id);
    if (r) redirect(`${residencePath(r)}#reserver`);
  }
  if (type === "espace" && id) {
    const e = await getEspace(id);
    if (e) redirect(`/espace/${e.slug || e.id}#reserver`);
  }

  // ── Sans bien choisi : lieux les plus fournis ──
  const places = stayPages(await getSeoLinks(true));
  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <h1 className="font-display text-2xl font-extrabold text-ink">Réserver</h1>
        <p className="mt-2 text-muted">Choisissez d'abord un bien à réserver.</p>
        <Link href="/annonces?reservable=1" className="btn-primary mt-6 bg-accent-600 hover:bg-accent-700">
          Voir les biens réservables
        </Link>
      </div>
      {places.length ? (
        <section className="mx-auto mt-12 max-w-4xl">
          <h2 className="font-display text-lg font-bold text-ink">Meublés par quartier</h2>
          <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {places.map((p) => (
              <li key={p.href}><Link href={p.href} className="text-sm text-muted hover:text-ink hover:underline">Meublés à {p.label}{p.count ? ` (${p.count})` : ""}</Link></li>
            ))}
          </ul>
          <Link href="/espace-evenementiel/cote-divoire" className="mt-6 inline-flex text-sm font-semibold text-ink underline">Salles et espaces événementiels</Link>
        </section>
      ) : null}
    </div>
  );
}

/** Page modifiable dans le constructeur (Apparence › Autres pages du site). */
export default async function ReserverPage(props: { params: any; searchParams: any }) {
  return <EditablePage slug="site-reserver" apercu={props.searchParams?.apercu} modifier={props.searchParams?.modifier}>{await ReserverPageContent(props)}</EditablePage>;
}
