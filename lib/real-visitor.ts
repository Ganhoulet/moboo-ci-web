/** Robots, aperçus de liens (WhatsApp, Facebook…), outils de mesure et scripts : jamais comptés comme visiteurs. */
const ROBOT = /(?<!cu)bot\b|bots?\/|crawl|spider|slurp|preview|facebookexternalhit|meta-external|whatsapp\/|telegram|embedly|headless|lighthouse|pagespeed|pingdom|uptime|gptbot|chatgpt|claude|perplexity|bytespider|yandex|google-inspectiontool|googleother|mediapartners|curl|wget|python|node-fetch|undici|axios|okhttp|java\/|go-http|puppeteer|playwright|phantom/i;

export const isRobot = (userAgent: string | null | undefined): boolean => !userAgent || userAgent.length < 20 || ROBOT.test(userAgent);

/** Total de vues à écrire sur la fiche, ou null (réglages : Détails de la propriété › Nombre de vues). */
export const publicViews = (views: number | null | undefined, cfg: { showViews?: boolean; minViews?: number }): number | undefined =>
  views && cfg.showViews !== false && views >= (cfg.minViews ?? 50) ? views : undefined;
