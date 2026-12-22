import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getEspace, getResidence } from "@/lib/api";
import { residencePath } from "@/lib/listing-url";
import { EditablePage } from "@/components/editable-page";

export const metadata: Metadata = { title: "Réserver" };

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

  // ── Fallback ──
  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <h1 className="font-display text-2xl font-extrabold text-ink">Réserver</h1>
        <p className="mt-2 text-muted">Choisissez d'abord un bien à réserver.</p>
        <Link href="/annonces?reservable=1" className="btn-primary mt-6 bg-accent-600 hover:bg-accent-700">
          Voir les biens réservables
        </Link>
      </div>
    </div>
  );
}

/** Page modifiable dans le constructeur (Apparence › Autres pages du site). */
export default async function ReserverPage(props: { params: any; searchParams: any }) {
  return <EditablePage slug="site-reserver" apercu={props.searchParams?.apercu} modifier={props.searchParams?.modifier}>{await ReserverPageContent(props)}</EditablePage>;
}
