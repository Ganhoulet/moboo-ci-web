import Link from "next/link";
import { supprimerAction, type Collecte, type EtatSource, type PlateformesData } from "./actions";
import { Essai, Frequence, ImportReleve, Interrupteur, Rafraichir } from "./controls";
import { SEG } from "./libelles";
import { Suivi } from "./suivi";

const dateFr = (iso: string | null, heure = false) => (iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", ...(heure ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "Africa/Abidjan" }) : "—");
const periodeFr = (p: string | null) => (p ? new Date(`${p}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : "—");

const ETAT: Record<NonNullable<EtatSource> | "aucun", { t: string; c: string }> = {
  ok: { t: "Fonctionne", c: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  bloquee: { t: "Bloquée par le site", c: "bg-red-50 text-red-800 ring-red-200" },
  interdite: { t: "Interdite (robots.txt)", c: "bg-red-50 text-red-800 ring-red-200" },
  erreur: { t: "Erreur", c: "bg-amber-50 text-amber-900 ring-amber-200" },
  aucun: { t: "Jamais collectée", c: "bg-slate-50 text-slate-600 ring-slate-200" },
};
const STATUT: Record<string, string> = { ok: "Réussie", en_cours: "En cours…", bloquee: "Bloquée", interdite: "Interdite", erreur: "Erreur", vide: "Aucun chiffre" };
const DECL: Record<Collecte["declencheur"], string> = { auto: "Planifiée", manuel: "Rafraîchir", import: "Import manuel", essai: "Essai limité" };
const nb = (n: number | undefined) => (n ?? 0).toLocaleString("fr-FR");

/** Back-office uniquement : ici, et seulement ici, les sources sont nommées. */
export function PlateformesView({ data }: { data: PlateformesData | null }) {
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/intelligence" className="text-sm font-semibold text-brand-800 hover:underline">← Intelligence immobilière</Link>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">Autres plateformes du marché</h1>
        <p className="max-w-3xl text-sm text-muted">
          Moboo lit, lentement, les pages publiques de grands sites d’annonces ivoiriens et n’en garde que des <strong>statistiques</strong> : prix médian, fourchette et nombre d’annonces par commune, type de bien et mois.
          Aucune annonce, photo, description, nom ni téléphone n’est conservé. Ces chiffres renforcent les estimations du tableau de bord et du « Marché en direct » de Moboo Pro,
          où ils apparaissent seulement sous le nom <strong>« Autres plateformes du marché »</strong>.
        </p>
      </div>
      {data === null ? <p className="text-sm text-red-600">Réglages indisponibles.</p> : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Dernière collecte</p><p className="mt-1 font-bold text-ink">{dateFr(data.derniere)}</p></div>
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Prochaine collecte</p><p className="mt-1 font-bold text-ink">{data.actif ? dateFr(data.prochaine) : "Collecte éteinte"}</p><p className="text-xs text-muted">{data.dateFixe ? "Date précise choisie" : data.actif ? `${data.frequenceMois === 1 ? "Chaque mois" : `Tous les ${data.frequenceMois} mois`}, vers 5 h` : ""}</p></div>
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="text-xs font-semibold uppercase text-muted">Chiffres utilisés</p><p className="mt-1 font-bold text-ink">{(data.sources.reduce((s, x) => s + x.points, 0) + data.imports.reduce((s, x) => s + x.points, 0)).toLocaleString("fr-FR")}</p><p className="text-xs text-muted">{data.fusion ? "dans les estimations" : "mis de côté (fusion éteinte)"}</p></div>
          </section>

          <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-bold text-ink">Réglages</h2>
            <Interrupteur champ="actif" on={data.actif} label="Collecte automatique" sous="Interrupteur général. Éteint : plus aucune page n’est lue (les chiffres déjà collectés restent utilisés)." />
            <Frequence mois={data.frequenceMois} dateFixe={data.dateFixe} />
            <Interrupteur champ="fusion" on={data.fusion} label="Utiliser ces chiffres dans les estimations" sous="Éteint : le tableau de bord et Moboo Pro reviennent aux seules données Moboo." />
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <Rafraichir disabled={!data.actif || data.enCours} />
              {data.enCours ? <span className="text-sm font-semibold text-sky-800">Collecte en cours… rechargez la page dans quelques minutes.</span> : null}
            </div>
            <p className="text-xs text-muted">
              Règles appliquées : le robots.txt de chaque site est relu avant chaque collecte ; une page toutes les {data.regles.delaiSecondes} s au moins, {data.regles.pagesMax} pages au plus par site ;
              robot identifié « {data.regles.robot} » ; aucune connexion, aucun contournement. Un site qui refuse ou bloque est éteint et signalé ci-dessous.
            </p>
          </section>

          <Suivi data={data} />

          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-1 font-bold text-ink">Sources</h2>
            <p className="mb-3 text-xs text-muted">Chaque source s’allume à part. Les sites qui interdisent la lecture automatique dans leur robots.txt (immobilier.ci, Afrimalin…) ne sont pas prévus : leurs chiffres peuvent entrer par l’import manuel.
              {data.regles.pagesEssai ? <> L’<strong>essai limité</strong> lit {data.regles.pagesEssai} pages au plus et montre le résultat dans l’historique, sans l’ajouter aux estimations.</> : null}</p>
            <ul className="divide-y divide-slate-100">
              {data.sources.map((s) => {
                const e = ETAT[s.etat ?? "aucun"];
                return (
                  <li key={s.id} className="flex flex-wrap items-start gap-3 py-3">
                    <div className="min-w-[220px] flex-1">
                      <Interrupteur champ="source" sourceId={s.id} on={s.actif} label={s.nom} sous={`${s.site} · rubriques : ${s.pages.join(", ")}`} />
                    </div>
                    <div className="text-right text-sm">
                      <span className={"inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 " + e.c}>{e.t}</span>
                      <p className="mt-1 text-xs text-muted">{s.points ? `${s.points} chiffres · ${periodeFr(s.periode)}` : "Aucun chiffre"}</p>
                      {s.message ? <p className="mt-1 max-w-sm text-xs text-red-700">{s.message}</p> : null}
                      {data.regles.pagesEssai ? <Essai source={s.id} nom={s.nom} pages={data.regles.pagesEssai} disabled={data.enCours} /> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-bold text-ink">Import manuel</h2>
            <p className="mb-3 text-xs text-muted">Relevés terrain, données achetées ou fournies par un partenaire. Faites d’abord un aperçu, puis importez. Ils comptent comme « Autres plateformes du marché ».</p>
            <ImportReleve />
            {data.imports.length ? (
              <ul className="mt-4 divide-y divide-slate-100 text-sm">
                {data.imports.map((i) => (
                  <li key={i.source} className="flex flex-wrap items-center gap-3 py-2">
                    <span className="font-semibold text-ink">{i.libelle}</span>
                    <span className="text-xs text-muted">{i.points} chiffres · {periodeFr(i.periode)} · importé le {dateFr(i.maj)}</span>
                    <form action={supprimerAction} className="ml-auto"><input type="hidden" name="source" value={i.source} /><button className="text-xs font-semibold text-red-700 hover:underline">Retirer</button></form>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-bold text-ink">Historique des collectes</h2>
            {data.collectes.length === 0 ? <p className="text-sm text-muted">Aucune collecte pour l’instant.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[940px] text-sm [&_td]:pr-3 [&_th]:pr-3">
                  <thead className="text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-1.5">Date</th><th className="py-1.5">Source</th><th className="py-1.5">Origine</th><th className="py-1.5">Résultat</th><th className="py-1.5 text-right">Pages</th><th className="py-1.5 text-right">Lues</th><th className="py-1.5 text-right">Doublons</th><th className="py-1.5 text-right">Prix absurdes</th><th className="py-1.5 text-right">Retenues</th><th className="py-1.5 text-right">Chiffres</th><th className="py-1.5 pl-4">Erreurs</th></tr></thead>
                  <tbody>
                    {data.collectes.map((c) => (
                      <tr key={c.id} className="border-t border-slate-100 align-top">
                        <td className="py-2 whitespace-nowrap">{dateFr(c.debut, true)}</td>
                        <td className="py-2 font-medium">{c.nom}</td>
                        <td className="py-2 text-xs">{DECL[c.declencheur] ?? c.declencheur}</td>
                        <td className={"py-2 text-xs font-semibold " + (c.statut === "ok" ? "text-emerald-700" : c.statut === "en_cours" ? "text-sky-700" : "text-red-700")}>{STATUT[c.statut] ?? c.statut}</td>
                        <td className="py-2 text-right tabular-nums">{c.pages}</td>
                        <td className="py-2 text-right tabular-nums">{c.lues ? nb(c.lues) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{c.lues ? nb(c.doublons) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{c.lues ? nb(c.ecartees) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{nb(c.annonces)}</td>
                        <td className="py-2 text-right tabular-nums">{c.points}</td>
                        <td className="py-2 pl-4 text-xs text-red-700 whitespace-pre-line">
                          {c.erreurs ?? ""}
                          {c.apercu?.length ? (
                            <details className="text-ink">
                              <summary className="cursor-pointer font-semibold text-brand-800">Voir le résultat de l’essai</summary>
                              <ul className="mt-1 min-w-[260px] space-y-0.5">
                                {c.apercu.map((a) => (
                                  <li key={`${a.commune}${a.tx}${a.seg}`}>{a.commune === "*" ? "Toutes communes" : a.commune} · {a.tx === "rent" ? "location" : "vente"} · {SEG[a.seg] ?? a.seg} : <b>{a.median.toLocaleString("fr-FR")} F</b> ({a.count} annonces)</li>
                                ))}
                              </ul>
                              <p className="mt-1 text-muted">Non ajouté aux estimations.</p>
                            </details>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
