import Link from "next/link";
import { ImportForm } from "../catalogues/import-form";
import { deleteCatalogue } from "../catalogues/actions";
import { majDemandeAction, type RelevesData } from "./actions";
import { PeriodePicker, RequestForm } from "./request-form";

const dateFr = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" }) : "—");
const defaultLabel = () => `Relevé annonces en ligne — ${new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Abidjan" })}`;

/** Bandeau de rappel (réutilisé sur la page Intelligence immobilière). */
export function ReleveRappel({ data }: { data: RelevesData | null }) {
  if (!data || (!data.enRetard && !data.bientot)) return null;
  const txt = !data.dernier
    ? "Aucun relevé des autres sites d’annonces n’a encore été importé."
    : data.enRetard
      ? `Le relevé du marché est à refaire : le dernier date du ${dateFr(data.dernier.maj)} (rappel tous les ${data.periodeMois} mois).`
      : `Prochain relevé du marché dans ${data.joursRestants} jour${data.joursRestants > 1 ? "s" : ""} (le ${dateFr(data.prochain)}).`;
  return (
    <div className={"flex flex-wrap items-center gap-3 rounded-xl p-3 text-sm ring-1 " + (data.enRetard ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-sky-50 text-sky-900 ring-sky-200")}>
      <span className="font-semibold">⏰ {txt}</span>
      <Link href="/admin/intelligence/releves" className="ml-auto font-bold underline">Demander un relevé →</Link>
    </div>
  );
}

/** Contenu de la page (séparé pour pouvoir l'afficher avec des données d'essai). */
export function RelevesView({ data }: { data: RelevesData | null }) {
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/intelligence" className="text-sm font-semibold text-brand-800 hover:underline">← Intelligence immobilière</Link>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">Relevés du marché</h1>
        <p className="max-w-3xl text-sm text-muted">
          Pour les zones où Moboo.ci a encore peu d’annonces, on relève régulièrement les prix affichés sur les autres sites d’annonces ivoiriens (pages publiques, sans nom ni numéro).
          Ces annonces <strong>ne sont jamais publiées</strong> : elles servent seulement aux statistiques du marché, et le relevé est cité sans nom de site.
        </p>
      </div>
      {data === null ? <p className="text-sm text-red-600">Relevés indisponibles.</p> : (
        <>
          <ReleveRappel data={data} />
          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Dernier relevé</p><p className="mt-1 font-bold text-ink">{data.dernier ? dateFr(data.dernier.maj) : "Aucun"}</p><p className="text-xs text-muted">{data.dernier ? `${data.dernier.total.toLocaleString("fr-FR")} annonces` : ""}</p></div>
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Prochain relevé</p><p className="mt-1 font-bold text-ink">{data.prochain ? dateFr(data.prochain) : "Dès maintenant"}</p><p className="text-xs text-muted">{data.enRetard ? "À faire" : `Dans ${data.joursRestants} jours`}</p></div>
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Fréquence</p><div className="mt-2"><PeriodePicker value={data.periodeMois} /></div></div>
          </section>
          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-bold text-ink">1. Demander un nouveau relevé</h2>
            <p className="mb-3 text-xs text-muted">Choisissez les zones : la demande est enregistrée et un texte prêt à transmettre s’affiche (méthode, règles à respecter, format du fichier attendu).</p>
            <RequestForm zones={data.zones} />
          </section>
          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-bold text-ink">2. Importer le fichier du relevé</h2>
            <p className="mb-3 text-xs text-muted">Le fichier CSV livré a les mêmes colonnes que les catalogues d’agences. Faites d’abord un aperçu, puis importez.</p>
            <ImportForm nature="releve" defaultSource={defaultLabel()} />
          </section>
          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-bold text-ink">Demandes</h2>
            {data.demandes.length === 0 ? <p className="text-sm text-muted">Aucune demande pour l’instant.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {data.demandes.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 py-2">
                    <span className="font-medium">{dateFr(d.le)}</span>
                    <span className="text-xs text-muted">{d.zones.length} zone{d.zones.length > 1 ? "s" : ""}{d.note ? ` · ${d.note}` : ""}</span>
                    <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + (d.statut === "traitee" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>{d.statut === "traitee" ? "Traitée" : "En attente"}</span>
                    <form action={majDemandeAction} className="ml-auto"><input type="hidden" name="id" value={d.id} /><input type="hidden" name="statut" value={d.statut === "traitee" ? "en_attente" : "traitee"} />
                      <button className="text-xs font-semibold text-brand-800 hover:underline">{d.statut === "traitee" ? "Remettre en attente" : "Marquer comme traitée"}</button></form>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-bold text-ink">Relevés importés</h2>
            {data.releves.length === 0 ? <p className="text-sm text-muted">Aucun relevé importé.</p> : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-1.5">Relevé</th><th className="py-1.5 text-right">Annonces</th><th className="py-1.5 pl-6">Importé le</th><th /></tr></thead>
                <tbody>
                  {data.releves.map((r) => (
                    <tr key={r.key} className="border-t border-slate-100">
                      <td className="py-2 font-medium">{r.label}</td>
                      <td className="py-2 text-right tabular-nums">{r.total.toLocaleString("fr-FR")}</td>
                      <td className="py-2 pl-6">{dateFr(r.maj)}</td>
                      <td className="py-2 text-right"><form action={deleteCatalogue}><input type="hidden" name="key" value={r.key} /><button className="text-xs font-semibold text-red-700 hover:underline">Retirer des statistiques</button></form></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
