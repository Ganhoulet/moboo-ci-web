/** Campagne de confirmation des annonceurs : types partagés (back-office, page du lien, bouton public). */

export type OcStatus = "todo" | "sent" | "confirmed" | "refused" | "partial" | "no_answer" | "hidden";
export type OcChannel = "whatsapp_manual" | "whatsapp" | "sms" | "email";

export const OC_STATUS: Record<OcStatus, [string, string]> = {
  todo: ["À envoyer", "bg-slate-100 text-slate-700"],
  sent: ["Envoyé", "bg-sky-100 text-sky-800"],
  confirmed: ["Confirmé", "bg-emerald-100 text-emerald-800"],
  refused: ["Refusé", "bg-red-100 text-red-800"],
  partial: ["Une partie seulement", "bg-amber-100 text-amber-800"],
  no_answer: ["Sans réponse", "bg-orange-100 text-orange-800"],
  hidden: ["Masqué", "bg-slate-800 text-white"],
};
export const OC_LEVEL: Record<string, [string, string]> = {
  haute: ["Suspicion haute", "bg-red-100 text-red-800"],
  moyenne: ["Suspicion moyenne", "bg-amber-100 text-amber-800"],
  faible: ["Faible", "bg-slate-100 text-slate-600"],
};
export const OC_CATEGORIES: [string, string][] = [
  ["agent", "Agents immobiliers"], ["agence", "Agences"], ["proprietaire", "Propriétaires"], ["hote_resi", "Hôtes Moboo Resi"], ["espace_event", "Espaces Moboo Event"],
];
export const OC_ORIGINS: [string, string][] = [
  ["studio", "Studio de publication"], ["quick", "Lien rapide"], ["am", "Annonces publiées par un commercial"], ["wordpress", "Reprise WordPress"], ["direct", "Inscription directe"],
];
export const OC_CHANNELS: [OcChannel, string][] = [
  ["whatsapp_manual", "WhatsApp (à la main, à la file)"], ["whatsapp", "WhatsApp automatique"], ["sms", "SMS"], ["email", "E-mail"],
];

export interface OcRow {
  id: string; phone: string; name: string; email: string | null; categories: string[]; categoryLabels: string[]; listings: number;
  origin: string; originLabel: string; createdBy: string | null; createdByName: string | null; originAt: string | null; lastLoginAt: string | null;
  phoneVerified: boolean; complaints: number; score: number; level: "haute" | "moyenne" | "faible"; scoreReasons: string[];
  status: OcStatus; statusLabel: string; channel: string | null; sentAt: string | null; sentCount: number; deadlineAt: string | null;
  remindedAt: string | null; answeredAt: string | null; answer: string | null; hiddenAt: string | null;
}
export interface OcItem { ref: string; kind: "listing" | "residence" | "espace"; title: string; photo: string | null; place: string | null; url: string; online?: boolean }
export interface OcEvent { id: string; confirmId: string; type: string; summary: string; actorName: string | null; createdAt: string; owner?: { id: string; name: string; phone: string } | null }
export interface OcSettings {
  delayDays: number; remindDaysBefore: number; expiryAction: "manual" | "hide"; defaultChannel: "whatsapp" | "sms" | "email"; badge: boolean; publicButton: boolean;
  waTemplate: string; testPhone: string; msgFirst: string; msgReminder: string; msgRefused: string; msgConfirmed: string; emailSubject: string;
}
export interface OcSendResult { id: string; name: string; phone: string; ok: boolean; wa?: string; reason?: string }

export const fmtDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");

export interface OcPublicView { name: string; phone: string; deadline: string | null; answered: boolean; answer: string | null; categories: string[]; items: OcItem[]; test: boolean }

/** Badge « Annonceur confirmé » d'un compte et bouton « Ce n'est pas moi » (réglages du back-office). */
export async function getOwnerConfirmPublic(account?: string | null): Promise<{ confirmed: boolean; publicButton: boolean }> {
  const { API_URL } = await import("./api");
  try {
    const r = await fetch(`${API_URL}/site/owner-confirm/badge/${encodeURIComponent(account || "-")}`, { next: { revalidate: 300 }, headers: { Accept: "application/json" } });
    if (!r.ok) return { confirmed: false, publicButton: false };
    const d = await r.json();
    return { confirmed: !!d?.confirmed, publicButton: d?.publicButton !== false };
  } catch {
    return { confirmed: false, publicButton: false };
  }
}

/** Adresse du recensement avec des filtres (valeurs vides retirées, changer un filtre revient à la page 1). */
export function ocListHref(sp: Record<string, string | undefined>, over: Record<string, string | undefined>): string {
  const merged: Record<string, string | undefined> = { ...sp, ...over };
  if (!("page" in over)) delete merged.page;
  const p = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]);
  const q = p.toString();
  return `/admin/moderation/confirmation${q ? `?${q}` : ""}`;
}

/** Canal proposé par défaut : celui des réglages s'il est branché, sinon WhatsApp à la main (toujours possible). */
export function pickChannel(def: string, channels: Record<string, boolean>): OcChannel {
  if (def === "sms" && channels.sms) return "sms";
  if (def === "email" && channels.email) return "email";
  if (def === "whatsapp" && channels.whatsapp) return "whatsapp";
  return "whatsapp_manual";
}
