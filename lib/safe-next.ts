/**
 * Page de retour après connexion : chemin interne uniquement (pas de redirection ouverte).
 * Refuse aussi les tabulations, retours à la ligne et barres obliques inverses, que les
 * navigateurs et `new URL()` effacent ou convertissent : « /\t/site.com » deviendrait
 * « //site.com », c'est-à-dire un autre site.
 */
export const safeNext = (n: unknown, fallback = "/mon-espace"): string => {
  const s = String(n ?? "");
  if (!s.startsWith("/") || s.length > 2000) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(s)) return fallback;
  if (s.startsWith("//")) return fallback;
  try {
    const base = "https://moboo.invalid";
    return new URL(s, base).origin === base ? s : fallback;
  } catch {
    return fallback;
  }
};
