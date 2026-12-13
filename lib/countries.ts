/** Pays proposés devant le numéro de téléphone (Côte d'Ivoire d'abord, puis la diaspora). */
export interface DialCountry { iso: string; name: string; dial: string; flag: string }

export const DIAL_COUNTRIES: DialCountry[] = [
  { iso: "CI", name: "Côte d’Ivoire", dial: "225", flag: "🇨🇮" },
  { iso: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { iso: "BE", name: "Belgique", dial: "32", flag: "🇧🇪" },
  { iso: "CH", name: "Suisse", dial: "41", flag: "🇨🇭" },
  { iso: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { iso: "US", name: "États-Unis", dial: "1", flag: "🇺🇸" },
  { iso: "GB", name: "Royaume-Uni", dial: "44", flag: "🇬🇧" },
  { iso: "DE", name: "Allemagne", dial: "49", flag: "🇩🇪" },
  { iso: "IT", name: "Italie", dial: "39", flag: "🇮🇹" },
  { iso: "ES", name: "Espagne", dial: "34", flag: "🇪🇸" },
  { iso: "NL", name: "Pays-Bas", dial: "31", flag: "🇳🇱" },
  { iso: "SN", name: "Sénégal", dial: "221", flag: "🇸🇳" },
  { iso: "ML", name: "Mali", dial: "223", flag: "🇲🇱" },
  { iso: "BF", name: "Burkina Faso", dial: "226", flag: "🇧🇫" },
  { iso: "GN", name: "Guinée", dial: "224", flag: "🇬🇳" },
  { iso: "TG", name: "Togo", dial: "228", flag: "🇹🇬" },
  { iso: "BJ", name: "Bénin", dial: "229", flag: "🇧🇯" },
  { iso: "NE", name: "Niger", dial: "227", flag: "🇳🇪" },
  { iso: "GH", name: "Ghana", dial: "233", flag: "🇬🇭" },
  { iso: "NG", name: "Nigeria", dial: "234", flag: "🇳🇬" },
  { iso: "LR", name: "Liberia", dial: "231", flag: "🇱🇷" },
  { iso: "CM", name: "Cameroun", dial: "237", flag: "🇨🇲" },
  { iso: "GA", name: "Gabon", dial: "241", flag: "🇬🇦" },
  { iso: "CG", name: "Congo", dial: "242", flag: "🇨🇬" },
  { iso: "CD", name: "RD Congo", dial: "243", flag: "🇨🇩" },
  { iso: "MA", name: "Maroc", dial: "212", flag: "🇲🇦" },
  { iso: "TN", name: "Tunisie", dial: "216", flag: "🇹🇳" },
  { iso: "DZ", name: "Algérie", dial: "213", flag: "🇩🇿" },
  { iso: "LB", name: "Liban", dial: "961", flag: "🇱🇧" },
  { iso: "AE", name: "Émirats arabes unis", dial: "971", flag: "🇦🇪" },
  { iso: "CN", name: "Chine", dial: "86", flag: "🇨🇳" },
];

export const CI = DIAL_COUNTRIES[0];

/**
 * Sépare un numéro saisi ou collé (« +33 6… », « 0033 6… », « 07 07… ») en pays + reste.
 * Sans indicatif : Côte d'Ivoire. Indicatif inconnu de la liste : `country` vaut null.
 */
export function splitPhone(raw: string, prefer?: string): { country: DialCountry | null; local: string } {
  const s = (raw || "").trim();
  if (!/^(\+|00)/.test(s)) return { country: CI, local: s };
  const digits = s.replace(/[^0-9]/g, "").replace(/^00/, "");
  const matches = DIAL_COUNTRIES.filter((c) => digits.startsWith(c.dial)).sort((a, b) => b.dial.length - a.dial.length);
  if (!matches.length) return { country: null, local: s };
  const best = matches.find((c) => c.iso === prefer && c.dial === matches[0].dial) ?? matches[0];
  return { country: best, local: digits.slice(best.dial.length) };
}
