import { fr1, reviewsLabel } from "@/lib/stay-reviews";

/** « ★ 4,8 (12 avis) » sur une carte ou près d'un titre. Rien tant qu'il n'y a pas d'avis. */
export function CardRating({ rating, count, className = "" }: { rating?: number | null; count?: number | null; className?: string }) {
  if (!count || !rating) return null;
  return (
    <span className={"inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-ink " + className} aria-label={`Note ${fr1(rating)} sur 5, ${reviewsLabel(count)}`}>
      <span className="text-amber-500" aria-hidden="true">★</span>
      <span className="font-semibold">{fr1(rating)}</span>
      <span className="text-muted">({reviewsLabel(count)})</span>
    </span>
  );
}
