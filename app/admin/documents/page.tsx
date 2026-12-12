import Link from "next/link";
import { DocumentTable } from "@/components/backoffice/documents/document-table";
import { FICHE_TEMPLATE } from "@/lib/fiches/fiche";
import { listDocuments } from "./actions";

export const dynamic = "force-dynamic";

/** Documents imprimables : livres blancs, ebooks, magazines de quartier. */
export default async function DocumentsPage() {
  // Les fiches d'annonces ont leur propre page (Marketing → Fiches d'annonces).
  const items = (await listDocuments())?.filter((d) => d.template !== FICHE_TEMPLATE) ?? null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Documents imprimables</h1>
          <p className="text-sm text-muted">Livres blancs, ebooks et magazines de quartier, prêts à exporter en PDF.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/documents/resi" className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">Zone Moboo Resi</Link>
          <Link href="/admin/documents/nouveau" className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Nouveau document</Link>
        </div>
      </div>
      {items === null ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">Liste indisponible pour le moment.</p> : null}
      {items && !items.length ? (
        <div className="rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold text-ink">Aucun document pour l’instant</p>
          <p className="mt-1 text-sm text-muted">Commencez par une page blanche ou par un modèle.</p>
        </div>
      ) : null}
      {items?.length ? <DocumentTable items={items} /> : null}
    </div>
  );
}
