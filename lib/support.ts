/**
 * Coordonnées du support client, affichées sur /aide, dans le pied de page et partout où
 * le site invite à « contacter Moboo ». Source unique : Réglages › Pages légales › Support
 * (back-office). Les valeurs ci-dessous ne servent que si un réglage est vide.
 */
import { waHref, waNumber } from "./whatsapp";

export const SUPPORT_EMAIL = "service@moboo.ci";
export const SUPPORT_PHONE = "07 89 31 13 23";
export const SUPPORT_WA_TEXT = "Bonjour Moboo.ci, j’ai besoin d’aide : ";

export interface SupportContact {
  email: string;
  /** Tel qu'affiché, au format international : « +225 07 89 31 13 23 ». */
  phone: string;
  telHref: string;
  mailHref: string;
  /** Conversation WhatsApp ouverte avec un message déjà rédigé. */
  whatsappHref: string;
}

type Legal = { supportEmail?: unknown; contactPhone?: unknown } | undefined;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** « 07 89 31 13 23 » → « +225 07 89 31 13 23 » ; un numéro étranger est laissé tel quel. */
export function displayPhone(raw: string): string {
  const n = waNumber(raw);
  if (n && n.startsWith("225") && n.length === 13) return `+225 ${n.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ")}`;
  return raw.trim();
}

export function supportContact(legal: Legal, message: string = SUPPORT_WA_TEXT): SupportContact {
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(legal?.supportEmail)) ? text(legal?.supportEmail) : SUPPORT_EMAIL;
  const raw = waNumber(text(legal?.contactPhone)) ? text(legal?.contactPhone) : SUPPORT_PHONE;
  const digits = waNumber(raw) as string;
  return {
    email,
    phone: displayPhone(raw),
    telHref: `tel:+${digits}`,
    mailHref: `mailto:${email}`,
    whatsappHref: waHref(raw, message) as string,
  };
}
