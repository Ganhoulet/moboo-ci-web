import type { MetadataRoute } from "next";
import { allEspaces, allResidences } from "@/lib/sitemap-lists";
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
  // Pas de `lastModified` quand la vraie date n'est pas connue : Google cesse de croire un plan où tout change chaque jour.
  const main = ["/", "/annonces", "/annonces?transaction=rent", "/annonces?transaction=sale", "/annonces?transaction=furnished", "/annonces?transaction=event", "/forfaits", "/annonceurs", "/publier", "/application", "/confidentialite", "/conditions-generales", "/suppression-compte"]
    .map((p, i) => ({ url: `${BASE}${p === "/" ? "" : p}`, changeFrequency: "daily" as const, priority: i === 0 ? 1 : 0.8 }));
  const seo = (await getSeoLinks(true))
    .filter((l) => l.kind === "landing" && !l.noindex)
    .map((l) => ({ url: `${BASE}/${l.slug}`, lastModified: new Date(l.updatedAt), changeFrequency: "daily" as const, priority: 0.7 }));
  // Indice des prix : page générale + une page par commune.
  const communes = (await getPriceCommunes()) ?? [];
  const land = await getLandM2();
  const prices = communes.length
    ? [{ url: `${BASE}/prix-immobilier`, changeFrequency: "weekly" as const, priority: 0.7 },
       ...communes.map((c) => ({ url: `${BASE}/prix-immobilier/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 }))]
    : [];
  if (land?.items.length) prices.push({ url: `${BASE}/prix-au-m2`, changeFrequency: "weekly" as const, priority: 0.7 });
  // Centre d'aide : accueil, publics, articles.
  const helpRows = (await getHelpSitemap()) ?? [];
  const help = [
    { url: `${BASE}/aide`, changeFrequency: "weekly" as const, priority: 0.6 },
    ...["premiers-pas", "locataires", "voyageurs", "proprietaires", "agents", "agences", "residences", "espaces", "paiements"].map((k) => ({ url: `${BASE}/aide/${k}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...helpRows.map((h) => ({ url: `${BASE}/aide/article/${h.slug}`, lastModified: new Date(h.updatedAt), changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
  // Espace professionnels.
  const pros = ["", "/agents", "/agences", "/proprietaires", "/residences", "/espaces"].map((x) => ({ url: `${BASE}/professionnels${x}`, changeFrequency: "weekly" as const, priority: 0.7 }));
  // Annuaire des agents : page générale + une page par zone couverte.
  const agents = [
    { url: `${BASE}/agents-immobiliers`, changeFrequency: "daily" as const, priority: 0.8 },
    // Seules les zones assez fournies (les autres sont en noindex).
    ...(await getZones()).filter((z) => z.indexable !== false).map((z) => ({ url: `${BASE}/agents-immobiliers/${z.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
  // Profils des agents et agences actifs (annonces en ligne ou avis).
  const profiles = (await getProSitemap()).map((x) => ({ url: `${BASE}${x.path}`, changeFrequency: "weekly" as const, priority: 0.5 }));
  // Résidences meublées réservables (adresses descriptives).
  const residences = (await allResidences()).map((x) => ({ url: `${BASE}${residencePath(x)}`, changeFrequency: "weekly" as const, priority: 0.6 }));
  // Espaces événementiels et de travail : chaque fiche, et une liste par type qui a au moins un espace.
  const venues = await allEspaces();
  const espaceTypes = new Set<string>(venues.map((x) => x.type));
  const espaces = venues.filter((x) => x.slug).map((x) => ({ url: `${BASE}/espace/${x.slug}`, changeFrequency: "weekly" as const, priority: 0.6 }));
  // « & » échappé : Next écrit l'adresse telle quelle dans le XML.
  const espaceLists = ESPACE_FILTERS.filter((t) => espaceTypes.has(t.v))
    .map((t) => ({ url: `${BASE}/annonces?transaction=event&amp;espace=${t.v}`, changeFrequency: "daily" as const, priority: 0.8 }));
  // Annonces en ligne (adresses descriptives).
  const listings = (await getListingUrls()).map((l) => ({ url: `${BASE}${l.path}`, lastModified: new Date(l.updatedAt), changeFrequency: "weekly" as const, priority: 0.5 }));
  // Séjours : indice des prix de la nuitée + repères qui ont au moins une résidence.
  const stays = [
    { url: `${BASE}/prix-nuitee`, changeFrequency: "daily" as const, priority: 0.7 },
    { url: `${BASE}/meuble-pres-de`, changeFrequency: "weekly" as const, priority: 0.6 },
    { url: `${BASE}/garantie-arrivee`, changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${BASE}/ou-dormir`, changeFrequency: "weekly" as const, priority: 0.5 },
    ...((await getEvents()) ?? []).map((e) => ({ url: `${BASE}/ou-dormir/${e.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...((await getLandmarks()) ?? []).filter((l) => l.residences > 0).map((l) => ({ url: `${BASE}/meuble-pres-de/${l.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
  ];
  // Pages libres publiées (back-office › Pages du site).
  const free = (await getFreeSitemap()).map((f) => ({ url: `${BASE}/pages/${f.path}`, lastModified: f.publishedAt ? new Date(f.publishedAt) : undefined, changeFrequency: "weekly" as const, priority: 0.6 }));
  return [...main, ...seo, ...free, ...prices, ...stays, ...help, ...pros, ...agents, ...profiles, ...residences, ...espaceLists, ...espaces, ...listings];
}
