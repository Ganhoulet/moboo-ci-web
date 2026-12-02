import Link from "next/link";
import { ChannelsSettings } from "@/components/backoffice/channels-settings";
import { getMessaging } from "./actions";

export const dynamic = "force-dynamic";

/** Centre marketing → Canaux d'envoi : SMS (fournisseurs), WhatsApp Business, e-mail. */
export default async function Channels() {
  const d = await getMessaging();
  if (!d) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Canaux d’envoi indisponibles (permission « Réglages du site » requise).</p>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
       <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Canaux d’envoi</h1>
        <p className="max-w-3xl text-sm text-muted">Branchez ici les services qui envoient les relances et les campagnes : <strong>SMS</strong> (Orange, Twilio, Infobip ou votre fournisseur local) et <strong>WhatsApp Business</strong>. Les clés sont chiffrées et ne sont plus jamais affichées après enregistrement. Ces mêmes canaux envoient les <strong>codes de vérification</strong> (inscription, connexion) : WhatsApp d’abord puis SMS en secours, ordre réglable dans <Link href="/admin/reglages/auth" className="font-semibold text-brand-800 hover:underline">Réglages › Connexion et inscription</Link>.</p>
       </div>
        <Link href="/admin/centre-marketing/canaux/codes" className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50">Journal des codes envoyés</Link>
      </div>
      <ChannelsSettings initial={d} />
    </div>
  );
}
