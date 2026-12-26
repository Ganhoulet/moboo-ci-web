import type { MetadataRoute } from "next";
import { listEspaces, listResidences } from "@/lib/api";
import { ESPACE_FILTERS } from "@/lib/espace-types";
import { residencePath } from "@/lib/listing-url";
import { getListingUrls, getSeoLinks } from "@/lib/seo";
import { getLandM2, getPriceCommunes } from "@/lib/prices";
import { getHelpSitemap } from "@/lib/help";
import { getProSitemap, getZones } from "@/lib/pro-reviews";
import { getLandmarks, getEvents } from "@/lib/stays";
import { getFreeSitemap } from "@/lib/free-pages";

export const dynamic = "force-dynamic"; // toujours à jour avec les pages SEO publiées
const BASE = (process.env.NEXT_PUBLIC_SITE_URL || "https://moboo.ci").replace(/\/+$/, "");

/** Plan du site : pages principales + pages SEO publiées (back-office → Pages SEO). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const main = ["/", "/annonces", "/annonces?transaction=rent", "/annonces?transaction=sale", "/annonces?transaction=furnished", "/annonces?transaction=event", "/forfaits", "/annonceurs", "/publier", "/application", "/confidentialite", "/conditions-generales", "/suppression-compte"]
    .map((p, i) => ({ url: `${BASE}${p === "/" ? "" : p}`, lastModified: now, changeFrequency: "daily" as const, priority: i === 0 ? 1 : 0.8 }));
  const seo = (await getSeoLinks(true))
    .filter((l) => l.kind === "landing" && !l.noindex)
    .map((l) => ({ url: `${BASE}/${l.slug}`, lastModified: new Date(l.updatedAt), changeFrequency: "daily" as const, priority: 0.7 }));
  // Indice des prix : page générale + une page par commune.
  const communes = (await getPriceCommunes()) ?? [];
  const land = await getLandM2();
  const prices = communes.length
    ? [{ url: `${BASE}/prix-immobilier`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
       ...communes.map((c) => ({ url: `${BASE}/prix-immobilier/${c.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 }))]
    : [];
  if (land?.items.length) prices.push({ url: `${BASE}/prix-au-m2`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 });
  // Centre d'aide : accueil, publics, articles.
  const helpRows = (await getHelpSitemap()) ?? [];
  const help = [
    { url: `${BASE}/aide`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 },
    ...["premiers-pas", "locataires", "voyageurs", "proprietaires", "agents", "agences", "residences", "espaces", "paiements"].map((k) => ({ url: `${BASE}/aide/${k}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...helpRows.map((h) => ({ url: `${BASE}/aide/article/${h.slug}`, lastModified: new Date(h.updatedAt), changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
  // Espace professionnels.
  const pros = ["", "/agents", "/agences", "/proprietaires", "/residences", "/espaces"].map((x) => ({ url: `${BASE}/professionnels${x}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }));
  // Annuaire des agents : page générale + une page par zone couverte.
  const agents = [
    { url: `${BASE}/agents-immobiliers`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 },
    // Seules les zones assez fournies (les autres sont en noindex).
    ...(await getZones()).filter((z) => z.indexable !== false).map((z) => ({ url: `${BASE}/agents-immobiliers/${z.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
  // Profils des agents et agences actifs (annonces en ligne ou avis).
  const profiles = (await getProSitemap()).map((x) => ({ url: `${BASE}${x.path}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.5 }));
  // Résidences meublées réservables (adresses descriptives).
  const residences: MetadataRoute.Sitemap = [];
  for (let page = 1; page <= 20; page++) {
    const r = await listResidences({ page, perPage: 100 }).catch(() => null);
    if (!r?.items.length) break;
    residences.push(...r.items.map((x) => ({ url: `${BASE}${residencePath(x)}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 })));
    if (residences.length >= r.total) break;
  }
  // Espaces événementiels et de travail : chaque fiche, et une liste par type qui a au moins un espace.
  const espaces: MetadataRoute.Sitemap = [];
  const espaceTypes = new Set<string>();
  for (let page = 1, seen = 0; page <= 20; page++) {
    const r = await listEspaces({ page, perPage: 100 }).catch(() => null);
    if (!r?.items.length) break;
    seen += r.items.length;
    for (const x of r.items) {
      espaceTypes.add(x.type);
      if (x.slug) espaces.push({ url: `${BASE}/espace/${x.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 });
    }
    if (seen >= r.total) break;
  }
  // « & » échappé : Next écrit l'adresse telle quelle dans le XML.
  const espaceLists = ESPACE_FILTERS.filter((t) => espaceTypes.has(t.v))
    .map((t) => ({ url: `${BASE}/annonces?transaction=event&amp;espace=${t.v}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 }));
  // Annonces en ligne (adresses descriptives).
  const listings = (await getListingUrls()).map((l) => ({ url: `${BASE}${l.path}`, lastModified: new Date(l.updatedAt), changeFrequency: "weekly" as const, priority: 0.5 }));
  // Séjours : indice des prix de la nuitée + repères qui ont au moins une résidence.
  const stays = [
    { url: `${BASE}/prix-nuitee`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 },
    { url: `${BASE}/meuble-pres-de`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 },
    { url: `${BASE}/garantie-arrivee`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${BASE}/ou-dormir`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.5 },
    ...((await getEvents()) ?? []).map((e) => ({ url: `${BASE}/ou-dormir/${e.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.6 })),
    ...((await getLandmarks()) ?? []).filter((l) => l.residences > 0).map((l) => ({ url: `${BASE}/meuble-pres-de/${l.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 })),
  ];
  // Pages libres publiées (back-office › Pages du site).
  const free = (await getFreeSitemap()).map((f) => ({ url: `${BASE}/pages/${f.path}`, lastModified: f.publishedAt ? new Date(f.publishedAt) : now, changeFrequency: "weekly" as const, priority: 0.6 }));
  return [...main, ...seo, ...free, ...prices, ...stays, ...help, ...pros, ...agents, ...profiles, ...residences, ...espaceLists, ...espaces, ...listings];
}
