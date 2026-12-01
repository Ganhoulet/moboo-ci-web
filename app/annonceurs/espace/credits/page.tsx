import Link from "next/link";
import { getAdZones } from "@/lib/ads";
import { AdsHub } from "@/components/ads-hub";
import { PageHeader } from "@/components/dashboard-ui";
import { TrackPurchase } from "@/components/tracking";
import { getAdsOverview } from "@/app/mon-espace/publicite/actions";
import { getMyInvoice } from "@/app/mon-espace/actions";

export const dynamic = "force-dynamic";

/** Crédits : solde, recharge (Jèko par défaut) et historique. */
export default async function AdvertiserCredits({ searchParams }: { searchParams: { facture?: string } }) {
  const [data, zones, invoice] = await Promise.all([getAdsOverview(), getAdZones(), searchParams.facture ? getMyInvoice(searchParams.facture) : Promise.resolve(null)]);
  if (!data) return <p className="rounded-2xl bg-white p-6 text-sm text-red-700 shadow-card">Crédits indisponibles pour le moment.</p>;
  return (
    <div className="space-y-6">
      <PageHeader title="Crédits" sub="1 crédit = 1 FCFA. Rechargez par Wave, Orange Money, MTN, Moov ou carte." />
      {invoice?.status === "paid" ? <TrackPurchase id={invoice.id} value={invoice.amount} /> : null}
      {invoice ? (
        <div className={"rounded-2xl p-4 text-sm " + (invoice.status === "paid" ? "bg-emerald-50 text-emerald-800" : invoice.status === "pending" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700")}>
          {invoice.status === "paid" ? <>✅ Recharge confirmée : {invoice.label}. Vos crédits sont disponibles.</>
            : invoice.status === "pending" ? <>⏳ Paiement en attente de confirmation ({invoice.number}). Actualisez dans quelques instants.</>
            : <>Le paiement n’a pas abouti ({invoice.number}). Vous pouvez réessayer.</>}
          {" "}<Link href={`/annonceurs/espace/factures/${invoice.id}`} className="font-bold underline">Voir la facture</Link>
        </div>
      ) : null}
      <AdsHub data={data} zones={zones} isPro={false} advertiser only={["history"]} initialTab="history" />
    </div>
  );
}
