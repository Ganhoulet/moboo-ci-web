// Redirections des anciennes adresses (WordPress) — exécuté dans le middleware (edge).
// Liste des redirections actives gardée en mémoire 60 s ; les adresses au format
// WordPress inconnues de la liste sont résolues une fois par l'API (règles automatiques).

type Entry = [target: string, code: number];
let cache: { at: number; map: Map<string, Entry> } | null = null;
let loading: Promise<void> | null = null;
// Adresses au format WordPress sans redirection (ex. « /a-louer », page SEO du nouveau site) :
// pas de nouvel appel à l'API pendant 10 min.
const misses = new Map<string, number>();

const WP_LIKE = /^\/(bien|property|properties|propriete|listing|agent|agency|agence|property-(type|status|city|area|state|feature|label)|author|ville|quartier|commune|zone|etat|type|type de bien|type-de-bien|statut|caract[ée]ristique|[ée]tiquette|agent_city|agent_category|produit|categorie-produit|category|houzez-studio|my-account|mon-compte|dashboard|tableau-de-bord|user-dashboard|my-profile|my-properties|favorite-properties|saved-searches|add-new-property|create-listing|submit-property|packages|membership|memberships|abonnement|abonnements|tarifs-abonnement|login|register|sign-up|wp-login\.php|wp-admin|privacy-policy|politique-de-confidentialite|search-results|advanced-search|half-map|for-rent|for-sale|a-louer|a-vendre|connexion-2|se-connecter-et-sinscrire)(\/|$)/;
// Anciennes pages WordPress à l'adresse exacte (sans sous-pages : « /en-vente/… » est une page du nouveau site).
const WP_EXACT = /^\/(connexion|politique-de-confidentialite-2|politique-generale-de-protection-des-donnees|privacy|suppression-de-compte|telecharger-application|frequently-asked-questions|biens|compare-properties|recherche-de-propriete|a-louer-2|acheter|en-vente|en-vente-2|vendre|agents|agences|agencies|nos-agents|trouver-un-agent|utilisateurs|mes-proprietes|mes-biens|modifier-le-profil|biens-favoris|saved-search|membership-info|les-factures|select-your-package|creer-une-annonce|publier-une-annonce|soumettre|faire-louer|typography|grid-full-width-4-cols|listings-with-elementor|with-content-bottom|board|en-maintenance|thank-you|remerciement)$/;
// « /connexion » seul est une ancienne adresse (→ /compte) ; ses sous-pages sont celles du nouveau site.
// « /application » : page de l'application Moboo.ci ; une ancienne règle mémorisée l'envoyait vers Moboo Pro.
const SKIP = /^\/(_next|api|admin|administration|mon-espace|compte)(\/|$)|^\/annonce\/|^\/connexion\/|^\/application\/?$/;

export function normalizePath(raw: string): string {
  let p = raw.split("?")[0];
  try { p = decodeURIComponent(p); } catch { /* tel quel */ }
  p = ("/" + p).replace(/\/{2,}/g, "/").toLowerCase();
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

function relayHeaders(ip: string): Record<string, string> {
  const key = process.env.SITE_RELAY_KEY;
  return { Accept: "application/json", ...(key ? { "X-Moboo-Relay-Key": key, ...(ip ? { "X-Moboo-Client-IP": ip } : {}) } : {}) };
}

async function load(api: string) {
  try {
    const r = await fetch(`${api}/site/redirects/map`, { headers: relayHeaders(""), signal: AbortSignal.timeout(cache?.map.size ? 2500 : 6000) });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { items: [string, string, number][] };
    cache = { at: Date.now(), map: new Map(d.items.map(([s, t, c]) => [s, [t, c]])) };
  } catch {
    // API indisponible : on garde l'ancienne liste et on ne réessaie qu'une minute plus tard
    // (sinon chaque visite attendrait le délai d'expiration). Aucune liste encore (démarrage) : nouvel
    // essai 5 s plus tard, sinon tous les renvois tomberaient en 404 pendant une minute.
    const empty = !cache?.map.size;
    cache = { at: Date.now() - (empty ? 55_000 : 0), map: cache?.map ?? new Map() };
  }
}

/** Destination d'une ancienne adresse, ou null. */
export async function findRedirect(api: string, pathname: string, search: URLSearchParams, ip: string, ua = ""): Promise<Entry | null> {
  if (SKIP.test(pathname)) return null;
  // QR codes (application, affiches, pages SEO) : jamais en cache, chaque scan est compté par l'API.
  const qrPath = /^\/q\/[a-z0-9]{4,12}\/?$/i.test(pathname);
  // « /app?p=123 » : QR « Vitrine » des versions 1.0.22 et avant de l'application Moboo.ci.
  // « /moboo-qr?property_id=123 » : QR « Agent CRM » de ces mêmes versions.
  const np = normalizePath(pathname);
  const appId = search.get("p") || (np === "/moboo-qr" ? search.get("property_id") : null) || "";
  if (qrPath || (["/", "/app", "/moboo-qr"].includes(np) && /^\d{1,10}$/.test(appId))) {
    try {
      const qs = new URLSearchParams({ path: pathname });
      for (const k of ["p", "t", "s"]) { const v = k === "p" ? appId : search.get(k); if (v) qs.set(k, v); }
      const r = await fetch(`${api}/site/redirects/resolve?${qs}`, {
        headers: { ...relayHeaders(ip), ...(ua ? { "X-Moboo-Client-UA": ua.slice(0, 300) } : {}) },
        signal: AbortSignal.timeout(2500), cache: "no-store",
      });
      if (!r.ok) return null;
      const d = (await r.json()) as { target: string; code: number };
      return d.target && d.code !== 404 ? [d.target, d.code] : null;
    } catch {
      return null;
    }
  }
  if (!cache || Date.now() - cache.at > 60_000) {
    // Une fois par minute au plus : on attend la liste à jour (2,5 s max ; sinon l'ancienne sert).
    loading ??= load(api).finally(() => { loading = null; });
    await loading;
  }
  const path = normalizePath(pathname);
  const shortLink = path === "/" && /^\d{1,10}$/.test(search.get("p") || "");
  // `t` (agent | agency) lève l'ambiguïté des identifiants récents des QR codes.
  const shortKey = `__p${search.get("p")}${search.get("t") ? `_${search.get("t")}` : ""}`;
  const hit = cache?.map.get(shortLink ? shortKey : path);
  if (hit) return hit;
  // Liens courts WordPress (?p=123) ou adresse au format WordPress pas encore connue.
  if (!shortLink && !WP_LIKE.test(path) && !WP_EXACT.test(path)) return null;
  const missKey = path === "/" ? shortKey : path;
  if (Date.now() - (misses.get(missKey) ?? 0) < 600_000) return null;
  try {
    const qs = new URLSearchParams({ path: pathname });
    for (const k of ["p", "t", "property_id", "post", "listing_id"]) { const v = search.get(k); if (v) qs.set(k, v); }
    // Ancienne adresse WordPress seulement : on attend davantage (sinon la 1re visite, Google compris, tombe en 404).
    const r = await fetch(`${api}/site/redirects/resolve?${qs}`, { headers: relayHeaders(ip), signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const d = (await r.json()) as { target: string; code: number };
    if (!d.target || d.code === 404) {
      if (misses.size > 5000) misses.clear();
      misses.set(missKey, Date.now());
      return null;
    }
    cache?.map.set(missKey, [d.target, d.code]);
    return [d.target, d.code];
  } catch {
    return null;
  }
}
