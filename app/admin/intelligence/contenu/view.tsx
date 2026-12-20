import Link from "next/link";
import { BlocsManager } from "./manager";
import type { ContenuData } from "./types";

/** Contenu de la page (séparé pour pouvoir l'afficher avec des données d'essai). */
export function ContenuView({ data }: { data: ContenuData | null }) {
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/intelligence" className="text-sm font-semibold text-brand-800 hover:underline">← Intelligence immobilière</Link>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">Contenu de « Mon marché »</h1>
        <p className="max-w-3xl text-sm text-muted">
          Choisissez ce que les professionnels voient dans l’écran « Mon marché » de Moboo Pro : ajoutez vos informations, changez l’ordre, masquez ce qui n’est pas utile.
          Les changements arrivent dans l’application en quelques minutes, sans mise à jour.
        </p>
      </div>
      {data ? <BlocsManager data={data} /> : <p className="rounded-lg bg-white p-6 text-sm text-muted ring-1 ring-slate-200">Contenu indisponible (droit « Application mobile » requis).</p>}
    </div>
  );
}
