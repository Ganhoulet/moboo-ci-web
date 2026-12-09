import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerConfirmActions } from "@/components/backoffice/owner-confirm-actions";
import { OC_LEVEL, OC_STATUS, fmtDate } from "@/lib/owner-confirm";
import { getOcDetail, getOcSettings } from "../actions";

export const dynamic = "force-dynamic";

/** Fiche d'un annonceur : biens, origine, indice de suspicion, historique de la confirmation. */
export default async function OwnerConfirmDetail({ params }: { params: { id: string } }) {
  const [d, conf] = await Promise.all([getOcDetail(params.id), getOcSettings()]);
  if (!d) notFound();
  const [sl, sc] = OC_STATUS[d.status] ?? OC_STATUS.todo;
  const [ll, lc] = OC_LEVEL[d.level] ?? OC_LEVEL.faible;
  const src = (d as any).sources ?? { accounts: [] };
  return (
    <div className="space-y-5">
      <Link href="/admin/moderation/confirmation" className="text-sm font-semibold text-brand-700 hover:underline">← Confirmation des annonceurs</Link>
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">{d.name || d.phone}</h1>
          <p className="text-sm text-muted">{d.phone}{d.email ? ` · ${d.email}` : ""} · {d.categoryLabels.join(", ") || "—"}</p>
          <p className="mt-2 text-sm"><span className="font-semibold">Origine :</span> {d.originLabel}{d.createdByName ? <> par <Link href={`/admin/moderation/confirmation?seller=${d.createdBy}`} className="font-semibold text-brand-700 hover:underline">{d.createdByName}</Link></> : null} · {fmtDate(d.originAt)}</p>
          <p className="text-sm"><span className="font-semibold">Connexion :</span> {d.lastLoginAt ? fmtDate(d.lastLoginAt) : "jamais"} · {d.phoneVerified ? "numéro vérifié" : "numéro jamais vérifié"}{d.complaints ? ` · ${d.complaints} plainte(s)` : ""}</p>
          {src.accounts?.length ? <p className="mt-1 text-xs">{src.accounts.map((a: string) => <Link key={a} href={`/admin/utilisateurs/${a}`} className="mr-2 text-brand-700 hover:underline">Fiche utilisateur →</Link>)}</p> : null}
        </div>
        <div className="text-right">
          <span className={"rounded px-2 py-1 text-xs font-semibold " + sc}>{sl}</span>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{d.score}</p>
          <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + lc}>{ll}</span>
          <ul className="mt-2 space-y-0.5 text-xs text-slate-600">{d.scoreReasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-ink">Biens ({d.items.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {d.items.map((i) => (
              <a key={i.ref} href={i.url} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 hover:ring-brand-400">
                {i.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.photo} alt="" loading="lazy" className="aspect-[4/3] w-full bg-slate-100 object-cover" />
                ) : <div className="aspect-[4/3] w-full bg-slate-100" />}
                <div className="p-2.5">
                  <p className="truncate text-sm font-semibold text-ink">{i.title}</p>
                  <p className="text-xs text-muted">{i.kind === "residence" ? "Résidence meublée" : i.kind === "espace" ? "Espace événementiel" : "Annonce"}{i.place ? ` · ${i.place}` : ""}</p>
                  {i.online === false ? <span className="mt-1 inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">Hors ligne</span> : null}
                </div>
              </a>
            ))}
            {!d.items.length ? <p className="text-sm text-muted">Aucun bien.</p> : null}
          </div>
        </section>
        <div className="space-y-4">
          <OwnerConfirmActions id={d.id} status={d.status} hasHidden={(d.hiddenItems?.length ?? 0) > 0} channels={conf?.channels ?? {}} />
          <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-display text-lg font-bold text-ink">Historique</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {d.events.map((e) => (
                <li key={e.id}>
                  <p className="text-slate-800">{e.summary}</p>
                  <p className="text-xs text-muted">{new Date(e.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} · {e.actorName ?? "—"}</p>
                </li>
              ))}
              {!d.events.length ? <li className="text-muted">Pas encore contacté.</li> : null}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
