import { AmbassadorsAdmin } from "@/components/backoffice/ambassadors-admin";
import { SITE_URL } from "@/lib/structured-data";
import { getAmbassadorsAdmin } from "./actions";

export const dynamic = "force-dynamic";

export default async function AmbassadeursPage() {
  const data = await getAmbassadorsAdmin();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Ambassadeurs</h1>
        <p className="max-w-3xl text-sm text-muted">
          Des agents invitent d’autres agents avec leur lien personnel. Un invité devient « actif » quand son numéro est vérifié et que ses annonces
          sont en ligne (ou qu’il paie un forfait). Après le délai de garde, l’ambassadeur reçoit ses Crédits Moboo et ses jours de forfait, l’invité ses crédits de bienvenue.
          Même appareil, même connexion, même contact ou plafond du mois : l’invité passe d’abord par vous.
        </p>
      </div>
      {data ? <AmbassadorsAdmin data={data} base={SITE_URL} /> : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Programme indisponible pour le moment (serveur pas encore à jour ?).</p>}
    </div>
  );
}
