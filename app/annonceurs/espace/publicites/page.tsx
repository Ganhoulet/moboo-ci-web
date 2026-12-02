import { getAdZones } from "@/lib/ads";
import { AdsHub } from "@/components/ads-hub";
import { PageHeader } from "@/components/dashboard-ui";
import { getAdsOverview } from "@/app/mon-espace/publicite/actions";

export const dynamic = "force-dynamic";

/** Créer une publicité (emplacements, bannières) et suivre ses statistiques. */
export default async function AdvertiserAds({ searchParams }: { searchParams: { tab?: string } }) {
  const [data, zones] = await Promise.all([getAdsOverview(), getAdZones()]);
  if (!data) return <p className="rounded-2xl bg-white p-6 text-sm text-red-700 shadow-card">Espace annonceur indisponible pour le moment.</p>;
  if (!data.pricing.enabled) return <p className="rounded-2xl bg-white p-6 text-sm text-muted shadow-card">La publicité n’est pas encore ouverte.</p>;
  return (
    <div className="space-y-6">
      <PageHeader title="Mes publicités" sub="Choisissez un emplacement, envoyez votre visuel, suivez affichages et clics par jour." />
      <AdsHub data={data} zones={zones} isPro={false} advertiser only={["placements", "banner"]} initialTab={searchParams.tab === "banner" ? "banner" : "placements"} />
    </div>
  );
}
