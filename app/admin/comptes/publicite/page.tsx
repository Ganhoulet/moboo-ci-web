import { getAdZones } from "@/lib/ads";
import { getSlotCatalog } from "@/lib/ad-slots";
import { AmSlotSale } from "@/components/backoffice/am-slot-sale";

export const dynamic = "force-dynamic";

/** Account managers : vente directe d'un emplacement publicitaire (pack mensuel) à un client. */
export default async function AmAdsSale() {
  const [catalog, zones] = await Promise.all([getSlotCatalog(), getAdZones()]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Vendre un emplacement publicitaire</h1>
        <p className="max-w-3xl text-sm text-muted">
          Vente directe à un client (pack mensuel) : la campagne est payée avec ses crédits Moboo et s’active tout de suite, sans file de validation.
          Si ses crédits ne suffisent pas, envoyez-lui le lien de paiement du montant manquant (Jèko par défaut), puis recommencez une fois payé.
        </p>
      </div>
      {catalog ? <AmSlotSale catalog={catalog} zones={zones} /> : <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Emplacements indisponibles pour le moment.</p>}
    </div>
  );
}
