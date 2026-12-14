/**
 * Boutons de téléchargement de l'app Moboo.ci (Google Play / App Store).
 * Pendant le test fermé, Google Play ouvre le formulaire d'accès anticipé ; l'App Store
 * porte le badge « Bientôt disponible » et ouvre le même formulaire (iPhone).
 * Réglages : Application mobile › Réglages › Boutiques (back-office).
 * Module pur (sans React) : testé par tests/app-stores.test.mjs.
 */
export type StorePlatform = "android" | "ios";

export interface StoreConfig {
  /** null : le bouton ouvre le formulaire d'accès anticipé. */
  playHref: string | null;
  appleHref: string | null;
  appleSoon: boolean;
  /** Test fermé ouvert par un groupe Google : le visiteur rejoint le groupe, puis installe. null : l'équipe ajoute les adresses. */
  testers: TesterLinks | null;
}

export interface TesterLinks { groupUrl: string; testUrl: string }

type MobileApp = { playStoreUrl?: unknown; playStoreDirect?: unknown; playTestGroupUrl?: unknown; playTestUrl?: unknown; appStoreUrl?: unknown; appStoreSoon?: unknown } | undefined;

const url = (v: unknown) => (typeof v === "string" && /^https:\/\//.test(v.trim()) ? v.trim() : "");

const startsWith = (v: unknown, prefix: string) => (url(v).startsWith(prefix) ? url(v) : "");

/** Les deux liens du test fermé, ou null tant qu'il en manque un (ou que l'adresse n'est pas celle de Google). */
export function testerLinks(mobile: MobileApp): TesterLinks | null {
  const groupUrl = startsWith(mobile?.playTestGroupUrl, "https://groups.google.com/");
  const testUrl = startsWith(mobile?.playTestUrl, "https://play.google.com/");
  return groupUrl && testUrl && mobile?.playStoreDirect !== true ? { groupUrl, testUrl } : null;
}

/** `overrides` : liens propres à un bloc (pied de page, bloc « Application »), prioritaires. */
export function storeConfig(mobile: MobileApp, overrides: { play?: string; apple?: string } = {}): StoreConfig {
  const play = url(overrides.play) || url(mobile?.playStoreUrl);
  const apple = url(overrides.apple) || url(mobile?.appStoreUrl);
  const playDirect = mobile?.playStoreDirect === true;
  const appleSoon = mobile?.appStoreSoon !== false || !apple;
  const playHref = playDirect && play ? play : null;
  return { playHref, appleHref: appleSoon ? null : apple, appleSoon, testers: playHref ? null : testerLinks(mobile) };
}

/** Message WhatsApp pré-rédigé envoyé à l'équipe après l'inscription (comme Resi et Event). */
export function earlyAccessWhatsappText(d: { name: string; phone: string; email: string; platform: StorePlatform }): string {
  return [
    `Bonjour Moboo, je souhaite recevoir la version anticipée de l’application Moboo.ci (${d.platform === "ios" ? "iPhone" : "Android"}).`,
    `Nom : ${d.name}`,
    `Numéro : ${d.phone}`,
    `E-mail : ${d.email}`,
  ].join("\n");
}

export function earlyAccessWhatsappUrl(waNumber: string, d: Parameters<typeof earlyAccessWhatsappText>[0]): string {
  const n = String(waNumber || "").replace(/\D/g, "") || "2250789311323";
  return `https://wa.me/${n}?text=${encodeURIComponent(earlyAccessWhatsappText(d))}`;
}

/** Même contrôle que l'API (beta-access) : message d'erreur en français, ou null. */
export function checkEarlyAccess(d: { name: string; phone: string; email: string }): string | null {
  const name = d.name.trim();
  if (name.length < 2 || name.length > 120) return "Indiquez votre nom.";
  if (/https?:|www\.|[<>{}]/i.test(name)) return "Le nom ne doit pas contenir de lien.";
  const digits = d.phone.replace(/\D/g, "").length;
  if (!/^[+\d\s().-]+$/.test(d.phone.trim()) || digits < 8 || digits > 15) return "Indiquez un numéro WhatsApp ou de téléphone valide.";
  if (d.email.trim().length > 160 || !/^[^@\s<>"']+@[^@\s<>"']+\.[a-z]{2,}$/i.test(d.email.trim())) return "Indiquez une adresse e-mail valide.";
  return null;
}

/** E-mails à coller dans Play Console (test fermé) : Android, ni ajoutés ni refusés, sans doublon. */
export function gmailListForPlay(items: { email: string; platform: string | null; status: string }[]): string[] {
  const out = new Set<string>();
  for (const r of items) {
    if ((r.platform ?? "android") !== "android" || r.status === "added" || r.status === "rejected") continue;
    const e = String(r.email || "").trim().toLowerCase();
    if (e) out.add(e);
  }
  return [...out];
}

const UTM = [["utm_source", "source"], ["utm_medium", "support"], ["utm_campaign", "campagne"], ["utm_content", "visuel"]] as const;

/** Campagne d'origine lue dans l'adresse (« Campagne : source=facebook · campagne=decembre »), vide sans utm. */
export function campaignLabel(search: string): string {
  const q = new URLSearchParams(search);
  const parts = UTM.map(([k, label]) => [label, (q.get(k) ?? "").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60)]).filter(([, v]) => v);
  return parts.length ? `Campagne : ${parts.map(([l, v]) => `${l}=${v}`).join(" · ")}` : "";
}
