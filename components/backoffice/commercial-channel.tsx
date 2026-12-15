import Link from "next/link";
import { listCampaigns } from "@/app/admin/centre-marketing/campagnes/actions";
import { STATUS, when } from "@/app/admin/centre-marketing/campagnes/status";
import { getOverview, getTemplates, type Channel, type Templates } from "@/app/admin/centre-commercial/actions";
import { BudgetMeters, Card, CATEGORY, DayChart, Days, fcfa, nb, pct, Setup, Tile, Unavailable, UsesTable } from "./commercial-ui";

const TPL: Record<string, [string, string]> = {
  APPROVED: ["Approuvé", "bg-emerald-100 text-emerald-800"], PENDING: ["En attente de Meta", "bg-amber-100 text-amber-800"], REJECTED: ["Refusé par Meta", "bg-red-100 text-red-800"],
  PAUSED: ["En pause chez Meta", "bg-amber-100 text-amber-800"], DISABLED: ["Désactivé par Meta", "bg-red-100 text-red-800"],
};

/** Page d'un canal : chiffres, campagnes et, pour WhatsApp, modèles de messages. */
export async function ChannelPage({ channel, jours }: { channel: Channel; jours?: string }) {
  const [o, list, tpl] = await Promise.all([getOverview(jours), listCampaigns(), channel === "whatsapp" ? getTemplates() : null]);
  if (!o) return <Unavailable />;
  const c = o.channels[channel];
  const wa = channel === "whatsapp";
  const campaigns = (list?.items ?? []).filter((x) => x.channel === channel).slice(0, 8);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Days base={`/admin/centre-commercial/${channel}`} days={o.days} />
        <Link href={`/admin/centre-marketing/campagnes/nouvelle?canal=${channel}`} className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Nouvelle campagne {wa ? "WhatsApp" : channel === "sms" ? "SMS" : "e-mail"}</Link>
      </div>
      <Setup o={o} channel={channel} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Envoyés" value={nb(c.sent)} />
        {wa ? <><Tile label="Reçus" value={pct(c.delivered, c.sent)} hint={nb(c.delivered)} /><Tile label="Lus" value={pct(c.read, c.sent)} hint={nb(c.read)} /></> : null}
        <Tile label="Échecs" value={nb(c.failed)} hint={c.failed ? <Link href={`/admin/centre-commercial/journal?canal=${channel}&statut=failed`} className="font-semibold text-brand-800 hover:underline">Voir pourquoi</Link> : undefined} />
        {wa ? null : <Tile label="Coût estimé" value={channel === "email" ? "Gratuit" : fcfa(c.cost)} />}
        {wa ? null : <Tile label="Désinscrits" value={nb(o.optouts[channel] ?? 0)} />}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Messages envoyés par jour"><DayChart o={o} channel={channel} /></Card>
        {wa ? <Card title="Coût et limites">
          <p className="text-sm text-slate-700">Coût estimé sur {o.days} jours : <strong>{fcfa(c.cost)}</strong></p>
          <BudgetMeters o={o} />
        </Card> : <Card title="Ce qui envoie des messages"><UsesTable uses={o.uses} channel={channel} /></Card>}
      </div>
      {wa ? <Card title="Ce qui envoie des messages"><UsesTable uses={o.uses} channel={channel} /></Card> : null}
      <Card title="Dernières campagnes" action={<Link href="/admin/centre-marketing/campagnes" className="text-sm font-semibold text-brand-800 hover:underline">Toutes les campagnes</Link>}>
        {campaigns.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {campaigns.map((x) => {
              const [l, cls] = STATUS[x.status] ?? STATUS.draft;
              return (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <Link href={`/admin/centre-marketing/campagnes/${x.id}`} className="min-w-0 font-semibold text-ink hover:underline">{x.name}</Link>
                  <span className="flex items-center gap-3 text-xs text-muted">{x.status === "draft" ? when(x.createdAt) : `${nb(x.sent)} sur ${nb(x.total)}`}<span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + cls}>{l}</span></span>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-muted">Aucune campagne sur ce canal.</p>}
      </Card>
      {wa && tpl ? <TemplatesCard tpl={tpl} prices={o.budget} /> : null}
    </div>
  );
}

function TemplatesCard({ tpl, prices }: { tpl: Templates; prices: { waMarketing: number; waUtility: number; waAuthentication: number } }) {
  const price = (cat: string) => (cat === "UTILITY" ? prices.waUtility : cat === "AUTHENTICATION" ? prices.waAuthentication : prices.waMarketing);
  return (
    <>
      <Card title="Modèles chez Meta">
        <p className="text-sm text-muted">Meta doit approuver le texte d’un message avant tout envoi. Vous créez les modèles dans WhatsApp Manager.</p>
        {!tpl.ok ? <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Modèles non lus : {tpl.error}</p> : null}
        {tpl.items.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {tpl.items.map((t) => {
              const [l, cls] = TPL[t.status] ?? [t.status, "bg-slate-100 text-slate-700"];
              return (
                <li key={`${t.name}:${t.language}`} className="min-w-0 space-y-1.5 rounded-lg p-3 ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2"><code className="break-all text-sm font-semibold text-ink">{t.name}</code><span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + cls}>{l}</span></div>
                  <p className="text-xs text-muted">{CATEGORY[t.category] ?? t.category} · environ {fcfa(price(t.category))} par personne{t.shape?.header === "IMAGE" ? " · image" : ""}{t.shape?.cards ? ` · carrousel de ${t.shape.cards} cartes` : ""}{t.shape?.buttons.length ? ` · ${t.shape.buttons.length} bouton${t.shape.buttons.length > 1 ? "s" : ""}` : ""}</p>
                  <p className="line-clamp-4 whitespace-pre-line text-sm text-slate-700">{t.body}</p>
                </li>
              );
            })}
          </ul>
        ) : tpl.ok ? <p className="text-sm text-muted">Aucun modèle pour le moment.</p> : null}
      </Card>
      {tpl.missing.length ? (
        <Card title="Textes conseillés à créer">
          <ul className="grid gap-3 lg:grid-cols-2">
            {tpl.missing.map((t) => (
              <li key={t.name} className="min-w-0 space-y-1.5 rounded-lg p-3 ring-1 ring-slate-200">
                <p className="text-sm font-semibold text-ink">{t.usage}</p>
                <p className="text-xs text-muted">Nom : <code className="break-all">{t.name}</code> · {CATEGORY[t.category] ?? t.category}</p>
                {t.header ? <p className="text-xs text-slate-700"><strong>En-tête :</strong> {t.header}</p> : null}
                {t.button ? <p className="text-xs text-slate-700"><strong>Bouton :</strong> {t.button}</p> : null}
                <p className="whitespace-pre-line text-sm text-slate-700">{t.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}
