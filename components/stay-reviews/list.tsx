"use client";

import { useMemo, useState } from "react";
import { REVIEW_CRITERIA, ratingWord, type StayReview, type StayReviewType } from "@/lib/stay-reviews";

const SORTS = [
  { key: "recent", label: "Les plus récents" },
  { key: "best", label: "Les mieux notés" },
  { key: "worst", label: "Les moins bien notés" },
] as const;
type Sort = (typeof SORTS)[number]["key"];

const month = (s: string) => new Date(s).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Liste des avis : tri par date (par défaut) ou par note, six d'abord puis « voir plus ». */
export function StayReviewList({ type, items }: { type: StayReviewType; items: StayReview[] }) {
  const [sort, setSort] = useState<Sort>("recent");
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => {
    const byDate = (a: StayReview, b: StayReview) => b.createdAt.localeCompare(a.createdAt);
    const list = [...items];
    if (sort === "recent") return list.sort(byDate);
    return list.sort((a, b) => (sort === "best" ? b.rating - a.rating : a.rating - b.rating) || byDate(a, b));
  }, [items, sort]);
  const shown = all ? sorted : sorted.slice(0, 6);
  const labels = REVIEW_CRITERIA[type];
  return (
    <div className="mt-4">
      {items.length > 1 ? (
        <label className="flex items-center justify-end gap-2 text-sm text-muted">
          Trier
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-ink">
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
      ) : null}
      <ul className="mt-3 space-y-3">
        {shown.map((v) => {
          const noted = labels.filter((c) => v.criteria?.[c.key]);
          return (
            <li key={v.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">{v.authorName.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{v.authorName}</p>
                  <p className="text-xs text-muted">{[v.context, month(v.createdAt)].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-ink">
                  <span className="text-amber-500" aria-hidden="true">★</span> {v.rating}<span className="font-normal text-muted">/5</span> · {ratingWord(v.rating)}
                </p>
              </div>
              {v.verified ? <p className="mt-2"><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">✓ {type === "residence" ? "Séjour vérifié" : "Réservation vérifiée"}</span></p> : null}
              {v.title ? <p className="mt-2 font-semibold text-ink">{v.title}</p> : null}
              {v.liked ? (
                <div className="mt-2 space-y-2 text-sm text-ink">
                  <p className="whitespace-pre-line"><span className="font-semibold text-emerald-700">J’ai aimé : </span>{v.liked}</p>
                  {v.improve ? <p className="whitespace-pre-line"><span className="font-semibold text-amber-700">À améliorer : </span>{v.improve}</p> : null}
                </div>
              ) : (
                <p className="mt-2 whitespace-pre-line text-sm text-ink">{v.comment}</p>
              )}
              {noted.length ? (
                <p className="mt-3 flex flex-wrap gap-1.5">
                  {noted.map((c) => <span key={c.key} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-ink">{c.short} <strong>{v.criteria![c.key]}/5</strong></span>)}
                </p>
              ) : null}
              {v.reply ? <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-muted"><strong className="text-ink">Réponse du gérant :</strong> {v.reply}</p> : null}
            </li>
          );
        })}
      </ul>
      {!all && sorted.length > 6 ? (
        <button type="button" onClick={() => setAll(true)} className="mt-3 w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-slate-200 hover:bg-slate-50">
          Voir les {sorted.length} avis
        </button>
      ) : null}
    </div>
  );
}
