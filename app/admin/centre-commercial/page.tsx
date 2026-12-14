import Link from "next/link";
import { BudgetMeters, Card, ChannelTable, DayChart, Days, fcfa, nb, pct, Running, Tile, Unavailable, UsesTable } from "@/components/backoffice/commercial-ui";
import { getOverview } from "./actions";

export const dynamic = "force-dynamic";

export default async function CommercialOverview({ searchParams }: { searchParams: { jours?: string } }) {
  const o = await getOverview(searchParams.jours);
  if (!o) return <Unavailable />;
  const wa = o.channels.whatsapp;
  const total = wa.sent + o.channels.email.sent + o.channels.sms.sent;
  const cost = wa.cost + o.channels.sms.cost;
  const link = "text-sm font-semibold text-brand-800 hover:underline";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Days base="/admin/centre-commercial" days={o.days} />
        <p className="text-xs text-muted">{o.since ? `Envois comptés depuis le ${new Date(o.since).toLocaleDateString("fr-FR")}.` : "Le comptage commence avec le prochain message envoyé."}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Messages envoyés" value={nb(total)} hint="WhatsApp, e-mail et SMS" />
        <Tile label="Reçus sur WhatsApp" value={pct(wa.delivered, wa.sent)} hint={`${nb(wa.delivered)} sur ${nb(wa.sent)}`} />
        <Tile label="Lus sur WhatsApp" value={pct(wa.read, wa.sent)} hint="Certaines personnes cachent la lecture" />
        <Tile label="Coût estimé" value={fcfa(cost)} hint={total ? `${fcfa(cost / total)} par message` : undefined} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Messages envoyés par jour"><DayChart o={o} /></Card>
        <Card title="Budget et limites" action={<Link href="/admin/centre-commercial/budget" className={link}>Modifier</Link>}><BudgetMeters o={o} /></Card>
      </div>
      <Card title="Par canal"><ChannelTable channels={o.channels} optouts={o.optouts} /></Card>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Campagnes en cours" action={<Link href="/admin/centre-marketing/campagnes" className={link}>Toutes les campagnes</Link>}><Running items={o.running} /></Card>
        <Card title="Ce qui envoie des messages" action={<Link href="/admin/centre-commercial/journal" className={link}>Voir le journal</Link>}><UsesTable uses={o.uses} /></Card>
      </div>
      <p className="text-xs text-muted">Les coûts sont des estimations, calculées avec les prix de l’onglet Budget. La facture de Meta et celle de votre opérateur SMS font foi.</p>
    </div>
  );
}
