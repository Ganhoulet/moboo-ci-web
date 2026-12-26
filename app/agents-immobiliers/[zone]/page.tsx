import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { DirectoryView } from "@/components/pros/directory-view";
import { atPlaces } from "@/lib/pro-summary";
import { getZoneSummary, getZones, searchPros, slugZone, type DirectoryQuery } from "@/lib/pro-reviews";

export const revalidate = 60;

/**
 * Zone sous sa forme unique (l'API regroupe « Angré. », « Cocody Angré »… en
 * « Angré ») et ses chiffres. Une variante redirige vers la page unique : une
 * seule page par lieu, comme le demande Google.
 */
async function load(raw: string) {
  const slug = slugZone(raw);
  const [res, zones, summary] = await Promise.all([searchPros({ zone: slug }), getZones(), getZoneSummary(slug)]);
  // `zone` absent : ancienne API (pas de regroupement) ; null : pas une zone (pays seul…).
  const canonical = res.zone === undefined ? slug : res.zone?.slug ?? null;
  const z = zones.find((x) => x.slug === (canonical ?? slug));
  const label = res.zone?.label || z?.label || slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return { slug, canonical, label, res, summary, indexable: !!z && z.indexable !== false && res.total > 0 };
}

export async function generateMetadata({ params, searchParams }: { params: { zone: string }; searchParams: { page?: string; q?: string; type?: string; sort?: string; verified?: string; minRating?: string } }): Promise<Metadata> {
  const { canonical, label, res, summary, indexable } = await load(params.zone);
  const p = summary?.pros;
  const where = atPlaces([label]);
  // Pages 2, 3… : adresse propre, pour que Google suive les liens vers tous les professionnels.
  const { q, type, sort, verified, minRating } = searchParams;
  const n = Math.floor(Number(searchParams.page));
  const page = n > 1 && n <= res.pages && !(q || type || sort || verified || minRating) ? n : 0;
  const who = p?.pros ? [p.agences ? `${p.agences} agence${p.agences > 1 ? "s" : ""}` : "", p.agents ? `${p.agents} agent${p.agents > 1 ? "s" : ""}` : ""].filter(Boolean).join(" et ") : `${res.total} professionnel${res.total > 1 ? "s" : ""}`;
  // Quelques avis seulement : pas une moyenne à annoncer à Google.
  const rating = p?.reviews && p.reviews >= 10 && p.rating ? ` Note moyenne ${String(p.rating).replace(".", ",")}/5 sur ${p.reviews} avis certifiés.` : "";
  return {
    title: `Agence immobilière ${where}${res.total > 1 ? ` : ${res.total} agents et agences` : " : agents et contacts"}${page ? ` (page ${page})` : ""}`,
    description: `Agence immobilière ou agent immobilier ${where} : ${who} sur Moboo.ci, avec leurs annonces en ligne et leur contact direct par téléphone ou WhatsApp.${rating}`,
    alternates: { canonical: `/agents-immobiliers/${canonical ?? ""}`.replace(/\/$/, "") + (page ? `?page=${page}` : "") },
    // Trop peu de professionnels : page utile aux visiteurs, mais pas proposée à Google.
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function AgentsZone({ params, searchParams }: { params: { zone: string }; searchParams: Record<string, string | undefined> }) {
  const { slug, canonical, label, summary } = await load(params.zone);
  if (canonical !== slug) {
    const rest = new URLSearchParams(Object.entries(searchParams).filter(([, v]) => v) as [string, string][]).toString();
    permanentRedirect(`/agents-immobiliers${canonical ? `/${canonical}` : ""}${rest ? `?${rest}` : ""}`);
  }
  const q: DirectoryQuery = { zone: slug, q: searchParams.q, type: searchParams.type, sort: searchParams.sort, verified: searchParams.verified, minRating: searchParams.minRating, page: searchParams.page };
  return <DirectoryView base={`/agents-immobiliers/${slug}`} query={q} zoneLabel={label} summary={summary} />;
}
