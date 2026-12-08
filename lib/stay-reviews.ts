// Avis des résidences meublées et des espaces événementiels (façon Booking / Airbnb,
// avec les mots d'ici). Mêmes clés, libellés et mots que l'application Moboo.ci et
// que le serveur (review-criteria.ts) : ne pas les changer d'un seul côté.
import { API_URL } from "./api";

export type StayReviewType = "residence" | "espace";

export const REVIEW_CRITERIA: Record<StayReviewType, { key: string; label: string; short: string }[]> = {
  residence: [
    { key: "cleanliness", label: "Propreté", short: "Propreté" },
    { key: "accuracy", label: "Conforme aux photos", short: "Conforme aux photos" },
    { key: "welcome", label: "Accueil du gérant", short: "Accueil du gérant" },
    { key: "comfort", label: "Confort : clim, eau, courant, wifi", short: "Confort" },
    { key: "location", label: "Quartier et accès", short: "Quartier et accès" },
    { key: "value", label: "Rapport qualité-prix", short: "Qualité-prix" },
  ],
  espace: [
    { key: "cleanliness", label: "Propreté des lieux", short: "Propreté" },
    { key: "accuracy", label: "Conforme aux photos", short: "Conforme aux photos" },
    { key: "welcome", label: "Accueil et disponibilité du gérant", short: "Accueil du gérant" },
    { key: "equipment", label: "Équipements : chaises, bâches, sono, groupe", short: "Équipements" },
    { key: "access", label: "Accès et parking", short: "Accès et parking" },
    { key: "value", label: "Rapport qualité-prix", short: "Qualité-prix" },
  ],
};

export const REVIEW_CONTEXTS: Record<StayReviewType, string[]> = {
  residence: ["Seul(e)", "En couple", "En famille", "Entre amis", "Mission de travail"],
  espace: ["Mariage", "Dot", "Anniversaire", "Baptême", "Funérailles", "Séminaire / réunion", "Autre"],
};

/** Mot associé à une note ou à une moyenne. */
export function ratingWord(avg: number | null | undefined): string {
  const n = Number(avg);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n >= 4.5) return "Au top";
  if (n >= 3.5) return "Très bien";
  if (n >= 2.5) return "Ça va";
  if (n >= 1.5) return "Peut mieux faire";
  return "Décevant";
}

/** « 4,8 » (virgule française, toujours une décimale). */
export const fr1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(".", ",");
/** « 12 avis », « 1 avis ». */
export const reviewsLabel = (n: number) => `${n} avis`;
/** « ★ 4,8 (12 avis) » ; vide sans avis. */
export const ratingLine = (rating: number | null | undefined, count: number | null | undefined) =>
  count && rating ? `★ ${fr1(rating)} (${reviewsLabel(count)})` : "";

export interface StayReview {
  id: string; authorName: string; rating: number; title: string | null; comment: string; createdAt: string;
  context?: string | null; criteria?: Record<string, number> | null; liked?: string | null; improve?: string | null;
  verified?: boolean; reply?: string | null;
}
export interface StayReviewSummary {
  enabled: boolean; count: number; average: number; distribution: number[]; items: StayReview[];
  word?: string; criteria?: Record<string, number>; verifiedCount?: number;
}

const EMPTY: StayReviewSummary = { enabled: false, count: 0, average: 0, distribution: [0, 0, 0, 0, 0], items: [] };

/** Avis approuvés d'un meublé ou d'un espace (cache 60 s, comme la fiche). */
export async function getStayReviews(type: StayReviewType, id: string): Promise<StayReviewSummary> {
  try {
    const res = await fetch(`${API_URL}/site/reviews?type=${type}&id=${encodeURIComponent(id)}`, { next: { revalidate: 60, tags: [`reviews-${type}-${id}`] }, headers: { Accept: "application/json" } });
    return res.ok ? ((await res.json()) as StayReviewSummary) : EMPTY;
  } catch {
    return EMPTY;
  }
}
