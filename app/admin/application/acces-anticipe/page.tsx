import Link from "next/link";
import { EarlyAccessBoard } from "@/components/early-access-board";
import { getSiteSettings } from "@/lib/settings";
import { getEarlyAccess } from "../actions";

export const dynamic = "force-dynamic";

/** Demandes d'accès anticipé à l'app Moboo.ci (boutons Google Play / App Store du site). */
export default async function EarlyAccessPage() {
  const [data, settings] = await Promise.all([getEarlyAccess(), getSiteSettings()]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Accès anticipé à l’application</h1>
          <p className="text-sm text-muted">
            Inscriptions envoyées depuis la page <Link href="/application" className="font-semibold text-brand-800 hover:underline">moboo.ci/application</Link> et les boutons Google Play et App Store du site. Copiez les adresses Gmail Android dans la liste des testeurs
            du test fermé (Google Play Console), puis envoyez le lien d’installation par WhatsApp ou par e-mail.
          </p>
        </div>
        <Link href="/admin/application/reglages" className="text-sm font-semibold text-brand-800 hover:underline">Liens des boutiques →</Link>
      </div>
      {data ? <EarlyAccessBoard items={data.items} whatsapp={data.settings?.whatsapp ?? ""} links={{ android: settings.mobile_app?.playStoreUrl ?? "", ios: settings.mobile_app?.appStoreUrl ?? "" }} /> : <p className="text-muted">Demandes indisponibles.</p>}
    </div>
  );
}
