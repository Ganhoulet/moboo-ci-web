/** Robots, aperçus de liens (WhatsApp, Facebook…), outils de mesure et scripts : jamais comptés comme visiteurs. */
const ROBOT = /(?<!cu)bot\b|bots?\/|crawl|spider|slurp|preview|facebookexternalhit|meta-external|whatsapp\/|telegram|embedly|headless|lighthouse|pagespeed|pingdom|uptime|gptbot|chatgpt|claude|perplexity|bytespider|yandex|google-inspectiontool|googleother|mediapartners|curl|wget|python|node-fetch|undici|axios|okhttp|java\/|go-http|puppeteer|playwright|phantom/i;

export const isRobot = (userAgent: string | null | undefined): boolean => !userAgent || userAgent.length < 20 || ROBOT.test(userAgent);

/** Robots connus comptés à part (moteurs de recherche, assistants, aperçus de liens) ; les scripts anonymes ne sont comptés nulle part. */
const KNOWN: [RegExp, string][] = [
  [/googlebot|google-inspectiontool|googleother|mediapartners/i, "google"], [/bingbot|bingpreview/i, "bing"], [/yandex/i, "yandex"], [/duckduckbot/i, "duckduckgo"],
  [/applebot/i, "apple"], [/facebookexternalhit|meta-external/i, "facebook"], [/^whatsapp\//i, "whatsapp"], [/telegrambot/i, "telegram"], [/twitterbot/i, "twitter"],
  [/linkedinbot/i, "linkedin"], [/gptbot|chatgpt|oai-searchbot/i, "openai"], [/claudebot|claude-/i, "claude"], [/perplexity/i, "perplexity"], [/bytespider/i, "tiktok"],
  [/ahrefsbot/i, "ahrefs"], [/semrushbot/i, "semrush"],
];
export const knownRobot = (userAgent: string | null | undefined): string | null => KNOWN.find(([re]) => re.test(userAgent ?? ""))?.[1] ?? null;

export type ViewCounts = { visitors: number; all: number };
/**
 * Ce que la fiche écrit (réglages : Détails de la propriété › Nombre de vues). Le total avec
 * robots le dit toujours : un annonceur ne doit pas prendre un robot pour un client.
 */
export function viewsLabel(c: ViewCounts | null | undefined, cfg: { viewsMode?: string; minViews?: number }): string | null {
  if (!c || cfg.viewsMode === "hidden") return null;
  const visitors = cfg.viewsMode === "visitors";
  const n = visitors ? c.visitors : c.all;
  if (n < Math.max(1, cfg.minViews ?? 50)) return null;
  const s = n > 1 ? "s" : "";
  return visitors ? `${n.toLocaleString("fr-FR")} vue${s}` : `${n.toLocaleString("fr-FR")} consultation${s}, robots compris`;
}
