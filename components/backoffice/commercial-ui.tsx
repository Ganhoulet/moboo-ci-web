import Link from "next/link";
import { DailyBars } from "@/components/app-charts";
import { CHANNEL, STATUS, when } from "@/app/admin/centre-marketing/campagnes/status";
import type { Channel, Overview, Totals } from "@/app/admin/centre-commercial/actions";

export const nb = (n: number) => n.toLocaleString("fr-FR");
export const fcfa = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} FCFA`;
export const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");
export const CATEGORY: Record<string, string> = { MARKETING: "Publicité", UTILITY: "Service", AUTHENTICATION: "Code de connexion", SERVICE: "Réponse" };
const BTN = "rounded-md bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50";

export const Unavailable = () => <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Centre commercial indisponible pour le moment. Réessayez dans quelques minutes.</p>;

export function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display font-bold text-ink">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function Tile({ label, value, hint }: { label: string; value: string; hint?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Days({ base, days }: { base: string; days: number }) {
  return (
    <div className="flex w-fit rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200">
      {[7, 30, 90].map((d) => <Link key={d} href={`${base}?jours=${d}`} aria-current={d === days ? "true" : undefined} className={"rounded-full px-3.5 py-1.5 text-sm font-semibold " + (d === days ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-50")}>{d} jours</Link>)}
    </div>
  );
}

/** Jauge du budget ou du plafond : la couleur est toujours doublée d'un texte. */
export function Meter({ label, used, max, text, hint }: { label: string; used: number; max: number; text: string; hint?: React.ReactNode }) {
  const p = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span className="font-semibold text-ink">{label}</span><span className="tabular-nums text-slate-600">{text}</span></div>
      <div role="meter" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-valuetext={text} className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className={"h-full rounded-full " + (p >= 100 ? "bg-red-600" : p >= 80 ? "bg-amber-500" : "bg-brand-600")} style={{ width: `${p}%` }} />
      </div>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function BudgetMeters({ o }: { o: Overview }) {
  const b = o.budget;
  const over = b.metaLimit !== null && b.metaLimit > 0 && b.waDailyCap >= b.metaLimit;
  return (
    <div className="space-y-4">
      {b.monthlyBudget > 0
        ? <Meter label="Budget du mois" used={b.spent} max={b.monthlyBudget} text={`${fcfa(b.spent)} sur ${fcfa(b.monthlyBudget)}`} hint={<>Campagnes, relances et parcours. Tous les envois du mois, codes et réservations compris : {fcfa(b.spentAll)}.</>} />
        : <p className="text-sm text-slate-700"><strong>{fcfa(b.spent)}</strong> dépensés ce mois-ci en campagnes et relances. Aucun budget maximum n’est fixé.</p>}
      <Meter label="Personnes contactées par WhatsApp en 24 h" used={b.reached24h} max={b.waDailyCap} text={`${nb(b.reached24h)} sur ${nb(b.waDailyCap)}`}
        hint={<>{b.metaLimit === null ? "Limite de Meta non lue : vérifiez-la dans WhatsApp Manager." : b.metaLimit === 0 ? "Meta ne vous fixe pas de limite." : `Limite fixée par Meta : ${nb(b.metaLimit)}.`} {over ? <strong className="text-red-700">Votre plafond doit rester sous cette limite.</strong> : null}</>} />
      <Meter label="Réponses WhatsApp gratuites ce mois-ci" used={b.freeReplies.used} max={b.freeReplies.max} text={`${nb(b.freeReplies.used)} sur ${nb(b.freeReplies.max)}`} />
    </div>
  );
}

const NAMES: Record<Channel, string> = { whatsapp: "WhatsApp", email: "E-mail", sms: "SMS" };
/** Chiffres par canal ; les SMS et e-mails n'ont pas d'accusé de réception. */
export function ChannelTable({ channels, optouts }: { channels: Record<Channel, Totals>; optouts: Record<string, number> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2 pr-3">Canal</th>{["Envoyés", "Reçus", "Lus", "Échecs", "Coût estimé", "Désinscrits"].map((h) => <th key={h} className="px-2 py-2 text-right">{h}</th>)}</tr></thead>
        <tbody>
          {(Object.keys(NAMES) as Channel[]).map((k) => {
            const c = channels[k];
            const wa = k === "whatsapp";
            return (
              <tr key={k} className="border-t border-slate-100 tabular-nums">
                <td className="py-2.5 pr-3"><Link href={`/admin/centre-commercial/${k}`} className="font-semibold text-brand-800 hover:underline">{NAMES[k]}</Link></td>
                <td className="px-2 text-right">{nb(c.sent)}</td>
                <td className="px-2 text-right">{wa ? `${nb(c.delivered)} (${pct(c.delivered, c.sent)})` : <span className="text-xs text-muted">non mesuré</span>}</td>
                <td className="px-2 text-right">{wa ? `${nb(c.read)} (${pct(c.read, c.sent)})` : <span className="text-xs text-muted">non mesuré</span>}</td>
                <td className="px-2 text-right">{nb(c.failed)}</td>
                <td className="px-2 text-right">{k === "email" ? "Gratuit" : fcfa(c.cost)}</td>
                <td className="px-2 text-right">{nb(optouts[k] ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function UsesTable({ uses, channel }: { uses: Overview["uses"]; channel?: Channel }) {
  const rows = uses.filter((u) => !channel || u.channel === channel);
  if (!rows.length) return <p className="text-sm text-muted">Aucun envoi sur cette période.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {rows.map((u) => (
        <li key={`${u.channel}:${u.use}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
          <span className="min-w-0"><span className="font-semibold text-ink">{u.label}</span>{channel ? null : <span className="text-muted"> · {NAMES[u.channel]}</span>}</span>
          <span className="tabular-nums text-slate-600">{nb(u.sent)} envoyé{u.sent > 1 ? "s" : ""}{u.failed ? ` · ${nb(u.failed)} échec${u.failed > 1 ? "s" : ""}` : ""}{u.channel === "email" ? "" : ` · ${fcfa(u.cost)}`}</span>
        </li>
      ))}
    </ul>
  );
}

export function Running({ items }: { items: Overview["running"] }) {
  if (!items.length) return <p className="text-sm text-muted">Aucune campagne en cours ou programmée.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {items.map((c) => {
        const [l, cls] = STATUS[c.status] ?? STATUS.draft;
        return (
          <li key={c.id} className="space-y-0.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/admin/centre-marketing/campagnes/${c.id}`} className="font-semibold text-ink hover:underline">{c.name}</Link>
              <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + cls}>{l}</span>
            </div>
            <p className="text-xs text-muted">{CHANNEL[c.channel]} · {c.status === "scheduled" ? `prévue ${when(c.scheduledAt)}` : `${nb(c.sent)} sur ${nb(c.total)} envoyés`}</p>
            {c.note ? <p className="text-xs text-amber-800">{c.note} {c.nextAt ? `Reprise prévue ${when(c.nextAt)}.` : "Ouvrez la campagne pour la reprendre."}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function DayChart({ o, channel }: { o: Overview; channel?: Channel }) {
  const data = o.byDay.map((d) => ({ day: d.day, value: channel ? d[channel] : d.whatsapp + d.email + d.sms }));
  return <DailyBars data={data} label="Messages envoyés par jour" unit="messages" />;
}

/** Ce qui manque pour qu'un canal serve aux campagnes. */
export function Setup({ o, channel }: { o: Overview; channel: Channel }) {
  const r = o.ready;
  const todo: [string, string, string][] = [];
  if (channel === "whatsapp") {
    if (!r.whatsapp) todo.push(["WhatsApp n’est pas encore connecté.", "/admin/centre-marketing/canaux", "Connecter WhatsApp"]);
    else if (!r.whatsappCampaigns) todo.push(["WhatsApp est connecté, mais éteint pour les campagnes.", "/admin/centre-marketing/canaux", "Allumer « Campagnes »"]);
  }
  if (channel === "sms") {
    if (!r.sms) todo.push(["Aucun fournisseur de SMS n’est branché.", "/admin/centre-marketing/canaux", "Choisir un fournisseur"]);
    else if (!r.smsCampaigns) todo.push(["Les SMS servent seulement aux codes de connexion.", "/admin/centre-marketing/canaux", "Autoriser les campagnes"]);
    if (!o.budget.sms) todo.push(["Le prix d’un SMS n’est pas renseigné : son coût est compté à zéro.", "/admin/centre-commercial/budget", "Indiquer le prix"]);
  }
  if (channel === "email" && !r.email) todo.push(["L’envoi d’e-mails n’est pas configuré sur le serveur.", "/admin/sante", "Voir la santé du site"]);
  if (!todo.length) return null;
  return (
    <div className="space-y-2">
      {todo.map(([t, href, l]) => (
        <div key={t} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"><span>{t}</span><Link href={href} className={BTN}>{l}</Link></div>
      ))}
    </div>
  );
}
