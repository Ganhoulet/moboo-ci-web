import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { knownRobot } from "./lib/real-visitor";
import { findRedirect } from "./lib/redirects-edge";

/**
 * Renouvelle la session du compte AVANT l'affichage des pages (le seul endroit,
 * avec les actions, où les cookies peuvent être réécrits). Le jeton d'accès
 * (cookie moboo_at) expire au bout de 2 h ; le jeton de rafraîchissement
 * (moboo_rt, 30 j) sert alors à en obtenir un nouveau, sans reconnexion.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://resi.moboo.ci/api/v1";
const AT = "moboo_at";
const RT = "moboo_rt";
const PROFILE = "moboo_profile";
// Identifiant anonyme du navigateur (anti-fraude : comptes multiples sur un même appareil).
const DID = "moboo_did";
// Ancien cookie « on travaille dans l'Espace équipe » : partagé entre tous les onglets, il
// faisait basculer le back-office complet vers l'Espace équipe (ex. un onglet Espace équipe
// ouvert qui interroge les alertes). Plus utilisé : effacé s'il traîne encore.
const PORTAL = "moboo_portal";
const TEAM = "/equipe";

/**
 * Espace équipe : /equipe/… affiche les écrans du back-office (/admin/…) dans un
 * cadre allégé, selon le rôle. Un lien /admin/… suivi DEPUIS une page /equipe/… (même
 * onglet, d'après la page d'origine) y reste ; « Back-office complet » (/admin?complet=1)
 * en sort. Chaque onglet suit donc son propre espace. Anciennes adresses du portail des
 * account managers (/am/…) : renvoyées vers l'Espace équipe. Les droits restent ceux de l'API.
 */
type Portal = { rewrite?: URL; redirect?: URL; cookie?: "clear" };
function fromTeam(req: NextRequest): boolean {
  const ref = req.headers.get("referer");
  if (!ref) return false;
  try {
    const u = new URL(ref);
    return u.host === req.nextUrl.host && (u.pathname === TEAM || u.pathname.startsWith(TEAM + "/"));
  } catch {
    return false;
  }
}
function portalOf(req: NextRequest): Portal {
  const p = req.nextUrl.pathname;
  const read = req.method === "GET" || req.method === "HEAD";
  const clear: Portal = req.cookies.has(PORTAL) ? { cookie: "clear" } : {};
  if (p === "/am" || p.startsWith("/am/")) {
    const url = req.nextUrl.clone();
    url.pathname = `${TEAM}/comptes${p.slice(3)}`;
    return { redirect: url };
  }
  if (p === TEAM || p.startsWith(TEAM + "/")) {
    const url = req.nextUrl.clone();
    url.pathname = p === TEAM ? "/admin/equipe" : "/admin" + p.slice(TEAM.length);
    return { ...clear, rewrite: url };
  }
  if (read && (p === "/admin" || p.startsWith("/admin/"))) {
    if (req.nextUrl.searchParams.get("complet") === "1") return clear;
    if (fromTeam(req)) {
      const url = req.nextUrl.clone();
      url.pathname = p === "/admin/equipe" ? TEAM : TEAM + p.slice("/admin".length);
      return { redirect: url };
    }
  }
  return clear;
}

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/**
 * Annonceur (entreprise › annonceur) : son espace est /annonceurs/espace, pas « Mon espace ».
 * Les liens des écrans communs (factures, messages, retour de paiement…) y sont renvoyés.
 */
function advertiserRedirect(req: NextRequest): URL | null {
  const p = req.nextUrl.pathname;
  if (p !== "/mon-espace" && !p.startsWith("/mon-espace/")) return null;
  if (p.startsWith("/mon-espace/paiement-test") || p.startsWith("/mon-espace/verification")) return null;
  let profile: { accountType?: string; accountSubtype?: string } | null = null;
  try { profile = JSON.parse(req.cookies.get(PROFILE)?.value || "null"); } catch { return null; }
  if (profile?.accountType !== "entreprise" || profile?.accountSubtype !== "annonceur") return null;
  const url = req.nextUrl.clone();
  const map: [RegExp, string][] = [
    [/^\/mon-espace\/publicite-services/, "/annonceurs/espace/fiche"],
    [/^\/mon-espace\/factures(\/.*)?$/, "/annonceurs/espace/factures$1"],
    [/^\/mon-espace\/messages(\/.*)?$/, "/annonceurs/espace/messages$1"],
    [/^\/mon-espace\/profil/, "/annonceurs/espace/compte"],
  ];
  const hit = map.find(([re]) => re.test(p));
  if (hit) url.pathname = p.replace(hit[0], hit[1]);
  else if (p.startsWith("/mon-espace/publicite")) {
    // Retour de paiement d'une recharge (?facture=…) : page Crédits ; sinon Mes publicités.
    url.pathname = url.searchParams.has("facture") ? "/annonceurs/espace/credits" : "/annonceurs/espace/publicites";
    url.searchParams.delete("tab");
  } else {
    url.pathname = "/annonceurs/espace";
    if (!url.searchParams.has("bienvenue")) url.search = "";
  }
  return url;
}

/**
 * Ancienne adresse provisoire (moboo-ci.vercel.app) : les pages partent vers l'adresse
 * officielle, en 308, chemin et paramètres gardés. Ne sont PAS redirigés :
 * - les appels des applications déjà installées (/wp-json, /api/v1/wp-json, photos
 *   /wp-content/uploads) : hors du champ de ce middleware (cf. matcher), ils restent relayés ;
 * - les envois (POST…) et les routes techniques /api/* : une redirection les casserait ;
 * - les adresses d'aperçu de Vercel (moboo-ci-git-….vercel.app), absentes de la liste.
 */
const OFFICIAL_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://moboo.ci").replace(/\/+$/, "");
const LEGACY_HOSTS = (process.env.LEGACY_HOSTS ?? "moboo-ci.vercel.app,moboo-ci-web.vercel.app")
  .split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);

function legacyHostRedirect(method: string, host: string, pathname: string, search: string): string | null {
  const h = host.split(":")[0].toLowerCase();
  if (!LEGACY_HOSTS.includes(h)) return null;
  let official: URL;
  try { official = new URL(OFFICIAL_URL); } catch { return null; }
  // Garde-fou : jamais de boucle si l'adresse officielle est elle-même dans la liste.
  if (LEGACY_HOSTS.includes(official.host.toLowerCase())) return null;
  if (method !== "GET" && method !== "HEAD") return null;
  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  return `${official.origin}${pathname}${search}`;
}

/** Robot connu (Google, Bing, aperçu WhatsApp…) sur une fiche : compté à part des visiteurs, sans retarder la page. */
function countRobot(req: NextRequest, ev: NextFetchEvent) {
  const key = process.env.SITE_RELAY_KEY;
  const ref = /^\/annonce\/([\w-]{6,200})$/.exec(req.nextUrl.pathname)?.[1];
  const robot = ref && key && req.method === "GET" ? knownRobot(req.headers.get("user-agent")) : null;
  if (!robot) return;
  ev.waitUntil(fetch(`${API_URL}/site/track/robot-view`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Moboo-Relay-Key": key! }, body: JSON.stringify({ ref, robot }), cache: "no-store",
  }).catch(() => undefined));
}

export async function middleware(req: NextRequest, ev: NextFetchEvent) {
  const official = legacyHostRedirect(req.method, req.headers.get("host") || "", req.nextUrl.pathname, req.nextUrl.search);
  if (official) return NextResponse.redirect(official, 308);
  const toAdvertiser = advertiserRedirect(req);
  if (toAdvertiser) return NextResponse.redirect(toAdvertiser, 307);
  const known = req.cookies.get(DID)?.value;
  const did = known && /^[\w-]{16,64}$/.test(known) ? known : crypto.randomUUID();
  req.headers.set("x-moboo-did", did);
  // Adresse de l'équipe (ep.moboo.ci, equipe.moboo.ci ; am.moboo.ci gardée) : l'accueil ouvre
  // l'Espace équipe, la connexion porte son nom ; rien n'y est indexé par les moteurs de recherche.
  const teamHost = /^(ep|equipe|am)\./i.test((req.headers.get("host") || "").split(":")[0]);
  if (teamHost) {
    req.headers.set("x-moboo-team-host", "1");
    if (req.nextUrl.pathname === "/") {
      const url = req.nextUrl.clone();
      url.pathname = TEAM;
      return NextResponse.redirect(url, 307);
    }
  } else req.headers.delete("x-moboo-team-host");
  const portal = portalOf(req);
  if (portal.redirect) return NextResponse.redirect(portal.redirect, 307);
  const res = await handle(req, portal.rewrite);
  if (res.status === 200) countRobot(req, ev);
  if (did !== known) res.cookies.set(DID, did, { ...cookieOpts, maxAge: 60 * 60 * 24 * 365 });
  if (portal.cookie === "clear") res.cookies.delete(PORTAL);
  if (teamHost) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

async function handle(req: NextRequest, rewrite?: URL): Promise<NextResponse> {
  // Anciennes adresses (WordPress) : redirection 301 avant tout le reste.
  if (req.method === "GET" || req.method === "HEAD") {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
    const r = await findRedirect(API_URL, req.nextUrl.pathname, req.nextUrl.searchParams, ip, req.headers.get("user-agent") || "");
    if (r) {
      const [target, code] = r;
      const url = /^https?:\/\//i.test(target) ? new URL(target) : new URL(target, req.nextUrl.origin);
      return NextResponse.redirect(url, code === 302 ? 302 : 301);
    }
    // Adresse avec « / » final (ex. anciens liens WordPress) : forme sans « / ».
    const p = req.nextUrl.pathname;
    if (p.length > 1 && p.endsWith("/")) {
      const url = new URL(req.url);
      url.pathname = p.replace(/\/+$/, "") || "/";
      return NextResponse.redirect(url.toString(), 308);
    }
  }
  // Chemin de la page pour les server components (SEO des pages existantes : lib/seo).
  req.headers.set("x-moboo-path", rewrite ? rewrite.pathname : req.nextUrl.pathname);
  if (rewrite) req.headers.set("x-moboo-portal", "equipe");
  else req.headers.delete("x-moboo-portal");
  const forward = () => (rewrite ? NextResponse.rewrite(rewrite, { request: { headers: req.headers } }) : NextResponse.next({ request: { headers: req.headers } }));
  const next = forward;
  const rt = req.cookies.get(RT)?.value;
  const hasAt = !!req.cookies.get(AT)?.value;
  if (hasAt || !rt) return next();

  let tokens: { accessToken?: string; refreshToken?: string; expiresIn?: number } | null = null;
  try {
    const key = process.env.SITE_RELAY_KEY;
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
    const r = await fetch(`${API_URL}/site/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        // Limite de l'API comptée par visiteur (cf. lib/relay).
        ...(key ? { "X-Moboo-Relay-Key": key, ...(ip ? { "X-Moboo-Client-IP": ip } : {}) } : {}),
      },
      body: JSON.stringify({ refreshToken: rt }),
      cache: "no-store",
    });
    if (r.ok) tokens = await r.json();
    else if (r.status < 500) tokens = { };   // refus explicite : session terminée
  } catch {
    return next(); // API injoignable : on réessaiera à la page suivante
  }

  if (tokens?.accessToken && tokens.refreshToken) {
    // Les server components de CETTE requête voient déjà le nouveau jeton…
    req.cookies.set(AT, tokens.accessToken);
    req.cookies.set(RT, tokens.refreshToken);
    const res = forward();
    // … et le navigateur le garde pour les suivantes.
    res.cookies.set(AT, tokens.accessToken, { ...cookieOpts, maxAge: tokens.expiresIn ?? 7200 });
    res.cookies.set(RT, tokens.refreshToken, { ...cookieOpts, maxAge: 60 * 60 * 24 * 30 });
    return res;
  }

  if (tokens) {
    // Session terminée : on nettoie ; l'espace compte renvoie vers la connexion.
    req.cookies.delete(RT);
    req.cookies.delete(PROFILE);
    const res = req.nextUrl.pathname.startsWith("/mon-espace")
      ? NextResponse.redirect(new URL("/compte", req.url))
      : forward();
    res.cookies.delete(RT);
    res.cookies.delete(PROFILE);
    return res;
  }
  return next();
}

export const config = {
  // Pages uniquement (pas les fichiers statiques ni les images).
  // wp-json, wp-content et pages Moboo Pro encore sur WordPress (rejoindre, dossier…) : transmis tels quels, cf. next.config.
  matcher: ["/((?!_next/static|img$|\\.well-known|_next/image|favicon|icon|apple-icon|robots|sitemap|wp-json|api/v1/wp-json|wp-content/uploads|(?:rejoindre|proprietaire|rattachement|dossier|depart)(?:/|$)|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
