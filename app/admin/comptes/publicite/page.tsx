import { getAdZones } from "@/lib/ads";
import { getSlotCatalog } from "@/lib/ad-slots";
import { AmSlotSale } from "@/components/backoffice/am-slot-sale";
import { AdLeads } from "@/components/backoffice/ad-leads";
import { getAdLeads } from "./actions";

export const dynamic = "force-dynamic";

/** Account managers : vente directe d'un emplacement publicitaire (pack mensuel) à un client. */
export default async function AmAdsSale() {
  const [catalog, zones, leads] = await Promise.all([getSlotCatalog(), getAdZones(), getAdLeads()]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Vendre un emplacement publicitaire</h1>
        <p className="max-w-3xl text-sm text-muted">
          Vente directe à un client (pack mensuel) : la campagne est payée avec ses crédits Moboo et s’active tout de suite, sans file de validation.
          Si ses crédits ne suffisent pas, envoyez-lui le lien de paiement du montant manquant (Jèko par défaut), puis recommencez une fois payé.
        </p>
      </div>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-bold text-ink">Demandes « Être rappelé »{leads?.counts?.new ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-sm text-amber-800">{leads.counts.new} à rappeler</span> : null}</h2>
        <p className="text-sm text-muted">Envoyées depuis la page « Annoncer sur Moboo » (banques, assurances, marques). Rappelez, puis créez la campagne ci-dessous une fois le client d’accord.</p>
        {leads ? <AdLeads items={leads.items} /> : <p className="text-sm text-muted">Demandes indisponibles pour le moment.</p>}
      </section>
      <h2 className="font-display text-lg font-bold text-ink">Créer une campagne pour un client</h2>
      {catalog ? <AmSlotSale catalog={catalog} zones={zones} /> : <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Emplacements indisponibles pour le moment.</p>}
    </div>
  );
}
