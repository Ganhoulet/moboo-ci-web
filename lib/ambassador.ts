/* Programme Ambassadeurs : types et textes partagés (site public, Mon espace, back-office). */

export const AMB_COOKIE = "moboo_amb";

export interface AmbassadorCard {
  code: string;
  ambassador: { name: string; avatarUrl: string | null; place: string | null; verified: boolean; profileUrl: string | null; listings: number };
  offer: { welcomeCredits: number; minListings: number; paidCounts: boolean };
}

export interface AmbassadorRules { minListings: number; paidCounts: boolean; holdDays: number; rewardCredits: number; rewardDays: number; welcomeCredits: number; windowDays: number }

export interface MyAmbassador {
  enabled: boolean;
  rules: AmbassadorRules;
  canJoin: boolean;
  invitedBy: { name: string; status: string; statusLabel: string; missing: string | null; welcomeCredits: number } | null;
  ambassador: { code: string; status: string; path: string } | null;
  stats?: { visits: number; signups: number; active: number; rewarded: number; credits: number; days: number };
  referrals?: { id: string; name: string; status: string; statusLabel: string; listings: number; missing: string | null; joinedAt: string; releaseAt: string | null; rewardCredits: number; rewardDays: number }[];
}

export const fcfa = (n: number) => Number(n || 0).toLocaleString("fr-FR").replace(/[  ]/g, " ");

/** Lien d'invitation avec la source du partage (comptée dans les statistiques de l'ambassadeur). */
export const inviteLink = (base: string, code: string, src?: string) =>
  `${base.replace(/\/+$/, "")}/ambassadeur/${encodeURIComponent(code)}${src ? `?src=${src}` : ""}`;

/** Message WhatsApp prêt à envoyer à un confrère. */
export function inviteMessage(name: string, r: Pick<AmbassadorRules, "welcomeCredits" | "minListings">) {
  const bonus = r.welcomeCredits > 0
    ? ` Avec mon lien, tu reçois ${fcfa(r.welcomeCredits)} crédits pour mettre tes annonces en avant dès que tu as ${r.minListings} annonce${r.minListings > 1 ? "s" : ""} en ligne.`
    : "";
  return `Salut ! J’utilise Moboo.ci pour publier mes biens et recevoir des clients. Inscris-toi comme agent, c’est rapide.${bonus}\n— ${name}`;
}

export const STATUS_TONE: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  review: "bg-amber-100 text-amber-900",
  holding: "bg-sky-100 text-sky-900",
  rewarded: "bg-emerald-100 text-emerald-900",
  rejected: "bg-rose-100 text-rose-900",
  expired: "bg-slate-100 text-slate-500",
};
