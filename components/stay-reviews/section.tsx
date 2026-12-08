import { REVIEW_CRITERIA, fr1, ratingWord, reviewsLabel, type StayReviewSummary, type StayReviewType } from "@/lib/stay-reviews";
import { StayReviewList } from "./list";
import { StayReviewBox } from "./form";

/**
 * Avis d'un meublé ou d'un espace : note générale et mot associé, barres par critère,
 * avis (contexte, séjour vérifié, réponse du gérant) et formulaire à critères.
 * La fiche reste en cache : la partie « mon avis » est chargée par le navigateur.
 */
export function StayReviewsSection({ type, id, path, data, moderation }: { type: StayReviewType; id: string; path: string; data: StayReviewSummary; moderation: boolean }) {
  if (!data.enabled) return null;
  const criteria = REVIEW_CRITERIA[type].filter((c) => data.criteria?.[c.key]);
  const who = type === "residence" ? "voyageurs" : "clients";
  return (
    <section id="avis" className="scroll-mt-24">
      <h2 className="font-display text-lg font-bold text-ink">Avis des {who}</h2>
      {data.count ? (
        <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="grid h-14 min-w-14 place-items-center rounded-xl bg-brand-800 px-2 font-display text-2xl font-black text-white">{fr1(data.average)}</span>
            <div>
              <p className="font-display text-xl font-extrabold text-ink">{data.word || ratingWord(data.average)}</p>
              <p className="text-sm text-muted">
                <span className="text-amber-500" aria-hidden="true">★</span> {fr1(data.average)} sur 5 · {reviewsLabel(data.count)}
                {data.verifiedCount ? ` · ${data.verifiedCount} ${type === "residence" ? (data.verifiedCount > 1 ? "séjours vérifiés" : "séjour vérifié") : (data.verifiedCount > 1 ? "réservations vérifiées" : "réservation vérifiée")}` : ""}
              </p>
            </div>
          </div>
          {criteria.length ? (
            <dl className="mt-4 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {criteria.map((c) => {
                const v = data.criteria![c.key];
                return (
                  <div key={c.key}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <dt className="text-ink">{c.label}</dt>
                      <dd className="shrink-0 font-semibold text-ink">{fr1(v)}</dd>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200" role="presentation">
                      <span className="block h-full rounded-full bg-brand-700" style={{ width: `${(v / 5) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </dl>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">Pas encore d’avis. {type === "residence" ? "Vous avez séjourné ici ?" : "Vous avez organisé un événement ici ?"} Soyez le premier à donner le vôtre.</p>
      )}

      {data.items.length ? <StayReviewList type={type} items={data.items} /> : null}

      <div id="donner-mon-avis" className="mt-5 scroll-mt-24">
        <StayReviewBox type={type} id={id} path={path} moderation={moderation} />
      </div>
    </section>
  );
}
