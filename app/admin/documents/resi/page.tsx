import Link from "next/link";
import { DocumentTable } from "@/components/backoffice/documents/document-table";
import { NewDocument } from "@/components/backoffice/documents/new-document";
import { isResiDoc, TEMPLATES } from "@/lib/documents/templates";
import { listDocuments } from "../actions";

export const dynamic = "force-dynamic";

/** Zone Moboo Resi : formation, proposition commerciale et tarifs, modifiables puis exportés en PDF. */
export default async function ResiDocumentsPage() {
  const all = await listDocuments();
  const items = all?.filter(isResiDoc) ?? null;
  const templates = TEMPLATES.filter((t) => t.group === "resi").map(({ key, name, description, format, kind }) => ({ key, name, description, format, kind, needsZone: false }));
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/documents" className="text-sm text-brand-700 hover:underline">← Documents</Link>
        <h1 className="font-display text-2xl font-extrabold text-ink">Documents Moboo Resi</h1>
        <p className="text-sm text-muted">Formation, proposition commerciale et tarifs pour les résidences meublées. Créez votre exemplaire, modifiez les textes, les images et les prix, puis exportez en PDF.</p>
      </div>
      {items === null ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">Liste indisponible pour le moment.</p> : null}
      {items?.length ? (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold text-ink">Vos documents</h2>
          <DocumentTable items={items} />
        </section>
      ) : null}
      <NewDocument templates={templates} zones={[]} blank={false} heading="Créer depuis un modèle Moboo Resi" />
      <p className="text-sm text-muted">Les prix des modèles reprennent les forfaits Moboo Resi de décembre 2026. Si vous changez un forfait, corrigez aussi vos documents.</p>
    </div>
  );
}
