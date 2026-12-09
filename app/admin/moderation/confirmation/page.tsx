import Link from "next/link";
import { OwnerConfirmTable } from "@/components/backoffice/owner-confirm-table";
import { OwnerConfirmSettings } from "@/components/backoffice/owner-confirm-settings";
import { OC_CATEGORIES, OC_ORIGINS, OC_STATUS, fmtDate, ocListHref, pickChannel, type OcStatus } from "@/lib/owner-confirm";
import { getOcJournal, getOcList, getOcSellers, getOcSettings, getOcStats, refreshOcAction } from "./actions";

export const dynamic = "force-dynamic";

const TABS: [string, string][] = [["recensement", "Recensement"], ["suivi", "Tableau de bord"], ["commerciaux", "Commerciaux"], ["journal", "Journal"], ["reglages", "Réglages"]];

function Count({ n, label, tone = "text-ink", href }: { n: number; label: string; tone?: string; href?: string }) {
  const inner = (
    <>
      <p className={"font-display text-2xl font-extrabold tabular-nums " + tone}>{n.toLocaleString("fr-FR")}</p>
      <p className="text-xs text-muted">{label}</p>
    </>
  );
  return href
    ? <Link href={href} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 hover:ring-brand-400">{inner}</Link>
    : <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">{inner}</div>;
}

type SP = Record<string, string | undefined>;
const qs = ocListHref;

/**
 * Modération → Confirmation des annonceurs : recenser ceux qui publient, leur demander de confirmer
 * que les annonces sont bien les leurs, masquer (sans supprimer) ceux qui disent non.
 */
export default async function OwnerConfirmPage({ searchParams: sp }: { searchParams: SP }) {
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab! : "recensement";
  const [stats, conf] = await Promise.all([getOcStats(), getOcSettings()]);
  if (!stats || !conf) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Confirmation des annonceurs indisponible.</p>;
  const b = stats.byStatus;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Confirmation des annonceurs</h1>
          <p className="max-w-3xl text-sm text-muted">
            Tous ceux qui publient (agents, agences, propriétaires, hôtes Resi, espaces Event) reçoivent un lien personnel pour confirmer que les annonces
            sont bien les leurs. « Non » : annonces et compte masqués tout de suite, en quarantaine. Rien n’est supprimé sans une action de l’équipe.
          </p>
        </div>
        <form action={refreshOcAction}><button className="rounded-md bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Mettre à jour le recensement</button></form>
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-slate-200 text-sm">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/moderation/confirmation?tab=${k}`} className={"-mb-px rounded-t-md px-3 py-2 font-semibold " + (tab === k ? "border border-b-white border-slate-200 bg-white text-ink" : "text-slate-500 hover:text-ink")}>{l}</Link>
        ))}
      </nav>

      {tab === "recensement" ? <Census sp={sp} defaultChannel={pickChannel(conf.settings.defaultChannel, conf.channels)} channels={conf.channels} /> : null}

      {tab === "suivi" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <Count n={stats.total} label="Annonceurs recensés" href={qs({}, {})} />
            <Count n={stats.sent} label="Ont reçu la demande" />
            <Count n={b.sent ?? 0} label="En attente de réponse" tone="text-sky-700" href={qs({}, { status: "sent" })} />
            <Count n={b.confirmed ?? 0} label="Confirmés" tone="text-emerald-700" href={qs({}, { status: "confirmed" })} />
            <Count n={b.partial ?? 0} label="Une partie seulement" tone="text-amber-700" href={qs({}, { status: "partial" })} />
            <Count n={b.refused ?? 0} label="Refusés (masqués)" tone="text-red-700" href={qs({}, { status: "refused" })} />
            <Count n={b.no_answer ?? 0} label="Sans réponse (à traiter)" tone="text-orange-700" href={qs({}, { status: "no_answer" })} />
            <Count n={b.hidden ?? 0} label="Masqués à l’échéance ou par l’équipe" href={qs({}, { status: "hidden" })} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Count n={b.todo ?? 0} label="Pas encore contactés" href={qs({}, { status: "todo" })} />
            <Count n={stats.highSuspicion} label="Suspicion haute (60 et plus)" tone="text-red-700" href={qs({}, { suspicion: "haute" })} />
            <Count n={stats.neverLoggedIn} label="Jamais connectés" href={qs({}, { never: "1" })} />
          </div>
          <p className="text-xs text-muted">
            Délai de réponse : {conf.settings.delayDays} jours{conf.settings.remindDaysBefore ? `, relance ${conf.settings.remindDaysBefore} jours avant l’échéance` : ", sans relance"}.
            À l’échéance : {conf.settings.expiryAction === "hide" ? "masquage automatique" : "liste « Sans réponse », l’équipe décide"}.
          </p>
        </div>
      ) : null}

      {tab === "commerciaux" ? <Sellers /> : null}
      {tab === "journal" ? <Journal page={Number(sp.page) || 1} /> : null}
      {tab === "reglages" ? <OwnerConfirmSettings s={conf.settings} channels={conf.channels} /> : null}
    </div>
  );
}

async function Census({ sp, defaultChannel, channels }: { sp: SP; defaultChannel: ReturnType<typeof pickChannel>; channels: Record<string, boolean> }) {
  const [list, sellers] = await Promise.all([getOcList({ ...sp, tab: undefined }), getOcSellers()]);
  if (!list) return <p className="text-sm text-red-600">Recensement indisponible.</p>;
  const sel = "input w-auto py-1.5 text-sm";
  return (
    <div className="space-y-3">
      <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/moderation/confirmation">
        <input name="q" defaultValue={sp.q} placeholder="Nom, numéro, e-mail" className="input w-56 py-1.5 text-sm" />
        <select name="category" defaultValue={sp.category ?? ""} className={sel} aria-label="Catégorie">
          <option value="">Toutes catégories</option>
          {OC_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="origin" defaultValue={sp.origin ?? ""} className={sel} aria-label="Origine">
          <option value="">Toutes origines</option>
          {OC_ORIGINS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="seller" defaultValue={sp.seller ?? ""} className={sel} aria-label="Créé par">
          <option value="">Créé par : tous</option>
          {sellers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.total})</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className={sel} aria-label="Statut">
          <option value="">Tous statuts</option>
          {(Object.keys(OC_STATUS) as OcStatus[]).map((k) => <option key={k} value={k}>{OC_STATUS[k][0]}</option>)}
        </select>
        <select name="suspicion" defaultValue={sp.suspicion ?? ""} className={sel} aria-label="Suspicion">
          <option value="">Toute suspicion</option>
          <option value="haute">Haute (60+)</option>
          <option value="moyenne">Moyenne (30-59)</option>
          <option value="faible">Faible</option>
        </select>
        <label className="flex items-center gap-1.5"><input type="checkbox" name="never" value="1" defaultChecked={sp.never === "1"} /> Jamais connecté</label>
        <select name="sort" defaultValue={sp.sort ?? ""} className={sel} aria-label="Tri">
          <option value="">Plus suspects d’abord</option>
          <option value="listings">Plus de biens d’abord</option>
          <option value="recent">Plus récents d’abord</option>
        </select>
        <button className="rounded-md bg-ink px-3 py-1.5 font-semibold text-white">Filtrer</button>
        <Link href="/admin/moderation/confirmation" className="text-xs font-semibold text-slate-500 hover:underline">Effacer</Link>
      </form>
      <p className="text-xs text-muted">
        {list.total.toLocaleString("fr-FR")} annonceur(s) · recensement du {fmtDate(list.refreshedAt)}{list.refreshing ? " (mise à jour en cours…)" : ""} · l’indice de suspicion
        additionne : jamais connecté (30), créé par un commercial et jamais récupéré (25), numéro jamais vérifié (20), plaintes (10 chacune), commercial avec beaucoup de refus (10).
      </p>
      <OwnerConfirmTable rows={list.rows} defaultChannel={defaultChannel} channels={channels} />
      {list.pages > 1 ? (
        <div className="flex items-center gap-3 text-sm">
          {list.page > 1 ? <Link href={qs(sp, { page: String(list.page - 1) })} className="font-semibold text-brand-700 hover:underline">← Précédent</Link> : null}
          <span className="text-muted">Page {list.page} / {list.pages}</span>
          {list.page < list.pages ? <Link href={qs(sp, { page: String(list.page + 1) })} className="font-semibold text-brand-700 hover:underline">Suivant →</Link> : null}
        </div>
      ) : null}
    </div>
  );
}

async function Sellers() {
  const rows = await getOcSellers();
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">Comptes créés ou publiés par chaque commercial (Studio de publication, liens rapides, annonces publiées pour un agent), et ce que les titulaires ont répondu.</p>
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-2">Commercial</th><th className="px-3 py-2">Comptes</th><th className="px-3 py-2">Biens</th><th className="px-3 py-2">Confirmés</th><th className="px-3 py-2">Refusés / sans réponse</th><th className="px-3 py-2">Taux de refus</th><th className="px-3 py-2">En attente</th></tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-4 py-3"><Link href={`/admin/moderation/confirmation?seller=${s.id}`} className="font-semibold text-ink hover:underline">{s.name}</Link></td>
                <td className="px-3 py-3 tabular-nums">{s.total}</td>
                <td className="px-3 py-3 tabular-nums">{s.listings}</td>
                <td className="px-3 py-3 tabular-nums text-emerald-700">{(s.byStatus.confirmed ?? 0) + (s.byStatus.partial ?? 0)}</td>
                <td className="px-3 py-3 tabular-nums text-red-700">{s.refused}</td>
                <td className="px-3 py-3">
                  {s.refusalRate == null ? <span className="text-muted">—</span> : (
                    <span className={"rounded px-1.5 py-0.5 text-xs font-bold " + (s.refusalRate >= 30 ? "bg-red-100 text-red-800" : s.refusalRate >= 10 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800")}>{s.refusalRate} %</span>
                  )}
                </td>
                <td className="px-3 py-3 tabular-nums text-muted">{(s.byStatus.todo ?? 0) + (s.byStatus.sent ?? 0)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={7} className="p-6 text-center text-muted">Aucun compte créé par un commercial dans le recensement.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Journal({ page }: { page: number }) {
  const j = await getOcJournal(page);
  if (!j) return <p className="text-sm text-red-600">Journal indisponible.</p>;
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <ul className="divide-y divide-slate-100 text-sm">
          {j.rows.map((e) => (
            <li key={e.id} className="flex flex-wrap gap-x-3 px-4 py-2.5">
              <span className="w-32 shrink-0 text-xs text-muted">{new Date(e.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
              {e.owner ? <Link href={`/admin/moderation/confirmation/${e.owner.id}`} className="font-semibold text-ink hover:underline">{e.owner.name || e.owner.phone}</Link> : null}
              <span className="text-slate-700">{e.summary}</span>
              <span className="text-xs text-muted">— {e.actorName ?? "—"}</span>
            </li>
          ))}
          {!j.rows.length ? <li className="p-6 text-center text-muted">Aucune action pour le moment.</li> : null}
        </ul>
      </div>
      {j.pages > 1 ? <p className="text-sm">{page > 1 ? <Link href={`?tab=journal&page=${page - 1}`} className="mr-3 text-brand-700">← Précédent</Link> : null}{page < j.pages ? <Link href={`?tab=journal&page=${page + 1}`} className="text-brand-700">Suivant →</Link> : null}</p> : null}
    </div>
  );
}
