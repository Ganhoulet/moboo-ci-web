import Link from "next/link";
import { KIND_LABEL, type DocRow } from "@/lib/documents/types";
import { DocumentListActions } from "./document-list-actions";

const when = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Abidjan" });

/** Liste des documents enregistrés (page générale et zone Moboo Resi). */
export function DocumentTable({ items }: { items: DocRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr><th className="px-4 py-2.5">Document</th><th className="px-3 py-2.5">Format</th><th className="px-3 py-2.5">Édition</th><th className="px-3 py-2.5">Statut</th><th className="px-3 py-2.5">Modifié</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((d) => (
            <tr key={d.id} className="align-top">
              <td className="px-4 py-3"><Link href={`/admin/documents/${d.id}`} className="font-semibold text-ink hover:text-brand-700 hover:underline">{d.title}</Link><p className="text-xs text-muted">{KIND_LABEL[d.kind] ?? d.kind} · {d.pages} page{d.pages > 1 ? "s" : ""}</p></td>
              <td className="px-3 py-3">{d.format}</td>
              <td className="whitespace-nowrap px-3 py-3">N° {d.edition}{d.editionDate ? <span className="block text-xs text-muted">{d.editionDate}</span> : null}</td>
              <td className="px-3 py-3"><span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + (d.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")}>{d.status === "published" ? "Publié" : "Brouillon"}</span></td>
              <td className="whitespace-nowrap px-3 py-3 text-muted">{when(d.updatedAt)}</td>
              <td className="px-4 py-3">
                <div className="flex flex-col items-end gap-1">
                  <Link href={`/admin/documents/${d.id}/imprimer`} className="text-sm font-semibold text-brand-700 hover:underline">Aperçu et PDF</Link>
                  <DocumentListActions id={d.id} title={d.title} edition={d.edition} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
