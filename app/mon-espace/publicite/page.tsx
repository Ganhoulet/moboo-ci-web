import { requireSpace } from "@/lib/member-space";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { PageHeader } from "@/components/dashboard-ui";
import { AdsHub } from "@/components/ads-hub";
import { getAdZones } from "@/lib/ads";
import { getAdsOverview } from "./actions";
import { getMyInvoice } from "../actions";
import { TrackPurchase } from "@/components/tracking";
import { isAdvertiser } from "@/lib/accounts";

export const dynamic = "force-dynamic";

/** Espace annonceur (façon Zillow) : Crédits Moboo, boost par zone, vitrine, partenaire de zone, bannières. */
export default async function Publicite({ searchParams }: { searchParams: { facture?: string; tab?: string; annonce?: string } }) {
  const account = getSession()!;
  await requireSpace(account.accountType, "publicite");
  // Annonceur (meubles, banque…) : seulement les outils qui ne demandent pas d'annonce.
  const advertiser = isAdvertiser(account);
  const [data, zones, invoice] = await Promise.all([
    getAdsOverview(), getAdZones(), searchParams.facture ? getMyInvoice(searchParams.facture) : Promise.resolve(null),
  ]);
  if (!data) return <p className="rounded-2xl bg-white p-6 text-sm text-red-700 shadow-card">Espace annonceur indisponible pour le moment.</p>;
  if (!data.pricing.enabled) return <p className="rounded-2xl bg-white p-6 text-sm text-muted shadow-card">L’espace annonceur n’est pas encore ouvert.</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Publicité" sub="Faites voir vos biens et votre entreprise : boost par zone, vitrine, partenaire de zone, bannières et emplacements (accueil, fiches, meublés, guides, espace pro, e-mails)." />
{advertiser ? null : (
            <Link href="/mon-espace/bien-verifie" className="block rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200 hover:ring-emerald-300">
        <strong>Badge « Vérifié Moboo »</strong> : un agent Moboo visite votre bien et certifie l’annonce. Plus de confiance, plus d’appels. <span className="font-semibold underline">Faire vérifier mes biens ›</span>
      </Link>
      )}
      <Link href="/mon-espace/publicite-services" className="block rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200 hover:ring-amber-300">
        <strong>Vous proposez un service ?</strong> Déménagement, nettoyage, aménagement… : affichez votre entreprise entre les annonces et recevez des demandes de devis. <span className="font-semibold underline">Publicités de services ›</span>
      </Link>
      {invoice?.status === "paid" ? <TrackPurchase id={invoice.id} value={invoice.amount} /> : null}
      {invoice ? (
        <div className={"rounded-2xl p-4 text-sm " + (invoice.status === "paid" ? "bg-emerald-50 text-emerald-800" : invoice.status === "pending" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700")}>
          {invoice.status === "paid" ? <>✅ Recharge confirmée : {invoice.label}. Vos crédits sont disponibles.</>
            : invoice.status === "pending" ? <>⏳ Paiement en attente de confirmation ({invoice.number}). Actualisez dans quelques instants.</>
            : <>Le paiement n’a pas abouti ({invoice.number}). Vous pouvez réessayer.</>}
          {" "}<Link href={`/mon-espace/factures/${invoice.id}`} className="font-bold underline">Voir la facture</Link>
        </div>
      ) : null}
      <AdsHub data={data} zones={zones} isPro={!advertiser && (data.pricing.partner.types ?? []).includes(account.accountType ?? "")} advertiser={advertiser}
        initialTab={searchParams.tab ?? (advertiser ? "placements" : undefined)} initialListing={searchParams.annonce} />
    </div>
  );
}
