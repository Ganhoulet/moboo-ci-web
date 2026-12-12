/** Partage d'un profil pro (agent, agence) : lien marqué par provenance et message WhatsApp prêt. */

/** Provenances reconnues par le moteur (statistiques « visites venues de vos partages »). */
export const SHARE_SOURCES = ["whatsapp", "facebook", "qr", "copie", "partage"] as const;
export type ShareSource = (typeof SHARE_SOURCES)[number];

/** Lien du profil marqué par provenance : les visites venues d'un partage sont comptées à part. */
export function profileLink(base: string, username: string, src: ShareSource) {
  return `${base.replace(/\/+$/, "")}/pro/${encodeURIComponent(username)}?src=${src}`;
}

/** Message pré-rédigé (son propre profil ou celui d'un autre). */
export function shareMessage({ name, mine, listings, rating }: { name: string; mine: boolean; listings: number; rating?: { note: number; count: number } | null }) {
  const bits = [
    listings ? `${listings} annonce${listings > 1 ? "s" : ""} en ligne` : null,
    rating && rating.count ? `noté ${rating.note.toLocaleString("fr-FR")}/5 (${rating.count} avis)` : null,
  ].filter(Boolean).join(", ");
  return mine
    ? `Bonjour ! Retrouvez toutes mes annonces immobilières sur Moboo${bits ? ` (${bits})` : ""} :`
    : `Je te recommande ${name} sur Moboo${bits ? ` : ${bits}` : ""}.`;
}
