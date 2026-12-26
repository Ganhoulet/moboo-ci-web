import Link from "next/link";
import { Card, Unavailable } from "@/components/backoffice/commercial-ui";
import { getOverview } from "../actions";
import { getChecks } from "./actions";
import { getAssistant } from "../../sejours/actions";
import { ListingChecks } from "@/components/backoffice/listing-checks";

export const dynamic = "force-dynamic";

const NUDGES: [string, string][] = [["demandes", "Demandes sans réponse"], ["expiration", "Annonces qui expirent"], ["sans_annonce", "Inscrits sans annonce"], ["inactif", "Agents inactifs"], ["a_completer", "Annonces à compléter"], ["presentation", "Profils sans présentation"], ["bilan", "Bilan mensuel"]];
const JOURNEYS: Record<string, string> = { pro: "Vers Moboo Pro", resi: "Vers Moboo Resi", event: "Vers Moboo Event", tri: "Comptes à classer" };

function State({ on }: { on: boolean }) {
  return <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + (on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700")}>{on ? "Allumé" : "Éteint"}</span>;
}

/** Messages qui partent seuls : relances des professionnels et parcours de conversion. */
export default async function Automations() {
  const [o, checks, assistant] = await Promise.all([getOverview("30"), getChecks(), getAssistant()]);
  if (!o) return <Unavailable />;
  const btn = "rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50";
  const wa = (on: boolean) => (on ? "WhatsApp est autorisé pour ces messages." : "WhatsApp est éteint pour ces messages : ils partent par les autres canaux choisis.");
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Relances des professionnels" action={<Link href="/admin/centre-marketing/relances" className={btn}>Régler</Link>}>
          <p className="text-sm text-muted">Un message part quand un agent, une agence ou un propriétaire a quelque chose à faire. {wa(o.ready.whatsappNudges)}</p>
          <ul className="divide-y divide-slate-100 text-sm">{NUDGES.map(([k, l]) => <li key={k} className="flex items-center justify-between py-2"><span className="text-ink">{l}</span><State on={o.automations.nudges.includes(k)} /></li>)}</ul>
        </Card>
        <Card title="Parcours de conversion" action={<Link href="/admin/centre-marketing/parcours" className={btn}>Régler</Link>}>
          <p className="text-sm text-muted">Une suite de messages pour faire découvrir vos applications. {wa(o.ready.whatsappJourneys)}</p>
          <ul className="divide-y divide-slate-100 text-sm">{Object.entries(JOURNEYS).map(([k, l]) => <li key={k} className="flex items-center justify-between py-2"><span className="text-ink">{l}</span><State on={o.automations.journeys.includes(k)} /></li>)}</ul>
        </Card>
      </div>
      <Card title="Vérification des annonces (« Toujours disponible » / « Déjà loué »)">
        {checks ? <ListingChecks initial={checks} /> : <p className="text-sm text-muted">Indisponible pour le moment (serveur pas encore à jour, ou droits « marketing » requis).</p>}
      </Card>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Assistant WhatsApp" action={<Link href="/admin/sejours/assistant" className={btn}>Régler</Link>}>
          <p className="text-sm text-muted">Répond tout seul sur le 01 04 11 13 44 avec de vrais biens : « studio Cocody 150 000 » reçoit des annonces en ligne et leurs liens ; un voyageur reçoit des résidences meublées. Il se tait dès qu’un commercial répond dans Conversations, et passe la main pour tout le reste.</p>
          {assistant ? <p className="text-sm"><State on={assistant.enabled} /> {assistant.enabled ? (assistant.testOnly ? "Mode test : répond seulement aux numéros choisis." : `Répond à tout le monde, ${assistant.maxPerDay} réponses au plus par personne et par jour.`) : "Allumez-le d’abord en mode test, avec votre numéro."}</p> : null}
        </Card>
        <Card title="Relances et tests de campagne" action={<Link href="/admin/centre-marketing/campagnes" className={btn}>Campagnes</Link>}>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li><strong className="text-ink">Le canal le moins cher d’abord</strong> : envoyez par e-mail, puis, sur la page de la campagne, « Relancer » ceux qui n’ont pas ouvert, par WhatsApp ou SMS.</li>
            <li><strong className="text-ink">WhatsApp non lu</strong> : relancez par SMS ceux qui n’ont pas lu, ou qui n’ont pas WhatsApp.</li>
            <li><strong className="text-ink">Test de deux messages</strong> : cochez « Tester deux messages » dans une campagne e-mail ou WhatsApp. Le meilleur part tout seul au reste des destinataires.</li>
          </ul>
        </Card>
      </div>
      <Card title="Messages aux voyageurs et aux hôtes" action={<Link href="/admin/centre-marketing/messages-voyageur" className={btn}>Régler</Link>}>
        <p className="text-sm text-muted">Demande reçue, confirmation, rappel la veille, annulation. Ces messages partent toujours : ni le budget ni les heures d’envoi ne les bloquent.</p>
      </Card>
    </div>
  );
}
