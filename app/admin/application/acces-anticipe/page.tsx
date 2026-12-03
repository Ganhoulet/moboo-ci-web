import Link from "next/link";
import { EarlyAccessBoard } from "@/components/early-access-board";
import { getEarlyAccess } from "../actions";

export const dynamic = "force-dynamic";

/** Demandes d'accès anticipé à l'app Moboo.ci (boutons Google Play / App Store du site). */
export default async function EarlyAccessPage() {
  const data = await getEarlyAccess();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Accès anticipé à l’application</h1>
          <p className="text-sm text-muted">
            Inscriptions envoyées depuis les boutons Google Play et App Store du site. Copiez les adresses Gmail Android dans la liste des testeurs
            du test fermé (Google Play Console), puis envoyez le lien d’installation par WhatsApp.
          </p>
        </div>
        <Link href="/admin/application/reglages" className="text-sm font-semibold text-brand-800 hover:underline">Liens des boutiques →</Link>
      </div>
      {data ? <EarlyAccessBoard items={data.items} whatsapp={data.settings?.whatsapp ?? ""} /> : <p className="text-muted">Demandes indisponibles.</p>}
    </div>
  );
}
