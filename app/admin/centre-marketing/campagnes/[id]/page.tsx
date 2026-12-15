import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignEditor } from "@/components/backoffice/campaign-editor";
import { CampaignActions } from "@/components/backoffice/campaign-actions";
import { CampaignFollowUp } from "@/components/backoffice/campaign-follow-up";
import { AB_METRIC_LABEL, FOLLOW_LABEL } from "@/lib/campaign-follow";
import { getCampaign } from "../actions";
import { getTemplates } from "../../../centre-commercial/actions";
import { CHANNEL, STATUS, when } from "../status";

export const dynamic = "force-dynamic";

/** Une campagne : modifiable tant qu'elle n'est pas partie, sinon rapport d'envoi. */
export default async function CampaignPage({ params }: { params: { id: string } }) {
  const c = await getCampaign(params.id);
  if (!c) notFound();
  const [l, cls] = STATUS[c.status] ?? STATUS.draft;
  const editable = c.status === "draft" || c.status === "scheduled";
  const templates = editable ? await getTemplates() : null;
  const done = c.counts.sent + c.counts.failed;
  const pct = c.total ? Math.round((done / c.total) * 100) : 0;
  return (
    <div className="space-y-4">
      <Link href="/admin/centre-marketing/campagnes" className="text-sm font-semibold text-brand-800 hover:underline">← Campagnes ciblées</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-extrabold text-ink">
          {c.name} <span className={"rounded px-2 py-0.5 text-xs font-semibold " + cls}>{l}</span>
        </h1>
        <CampaignActions id={c.id} status={c.status} />
      </div>
      {c.parent ? <p className="text-sm text-muted">Relance de <Link href={`/admin/centre-marketing/campagnes/${c.parent.id}`} className="font-semibold text-brand-800 hover:underline">« {c.parent.name} »</Link> : personnes qui {FOLLOW_LABEL[c.audience.followIf ?? "all"]}.</p> : null}
      {c.status === "scheduled" ? <p className="rounded-md bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">Envoi programmé le <strong>{when(c.scheduledAt)}</strong>. Toute modification la remet en brouillon.</p> : null}

      {c.note ? <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"><strong>{c.note}</strong> {c.nextAt ? `L’envoi reprendra tout seul : ${when(c.nextAt)}.` : "Augmentez le budget dans le Centre commercial, puis touchez « Reprendre l’envoi »."}</p> : null}

      {editable ? (
        <CampaignEditor variables={c.variables} templates={templates} parent={c.parent} initial={{
          id: c.id, name: c.name, channel: c.channel, audience: c.audience, subject: c.subject, body: c.body, waTemplate: c.waTemplate, waLanguage: c.waLanguage, waVars: c.waVars, pushApp: c.pushApp, link: c.link,
          waHeader: c.waHeader, waButtons: c.waButtons, listingIds: c.listingIds, abPercent: c.abPercent, abHours: c.abHours, abMetric: c.abMetric, abVariant: c.abVariant,
        }} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {([["Destinataires", c.total, "text-ink"], ["Envoyés", c.counts.sent, "text-emerald-700"], ["Échecs", c.counts.failed, c.counts.failed ? "text-red-700" : "text-ink"], [c.counts.held ? "En attente (dont résultat du test)" : "En attente", c.counts.pending + (c.counts.held ?? 0), "text-ink"]] as const).map(([k, v, t]) => (
              <div key={k} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className={"font-display text-2xl font-extrabold tabular-nums " + t}>{v.toLocaleString("fr-FR")}</p><p className="text-xs text-muted">{k}</p></div>
            ))}
          </div>
          {c.tracking || c.cost ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([
                ...(c.tracking && c.channel === "whatsapp" ? [["Reçus", (c.tracking.delivered ?? 0).toLocaleString("fr-FR")], ["Lus", (c.tracking.read ?? 0).toLocaleString("fr-FR")], ["Non remis par WhatsApp", (c.tracking.undelivered ?? 0).toLocaleString("fr-FR")]] : []),
                ...(c.tracking && c.channel === "email" ? [["Ouverts", `${(c.tracking.opened ?? 0).toLocaleString("fr-FR")}${c.counts.sent ? ` · ${Math.round(((c.tracking.opened ?? 0) / c.counts.sent) * 100)} %` : ""}`], ["Cliqués", `${(c.tracking.clicked ?? 0).toLocaleString("fr-FR")}${c.counts.sent ? ` · ${Math.round(((c.tracking.clicked ?? 0) / c.counts.sent) * 100)} %` : ""}`]] : []),
                ["Coût estimé", `${(c.cost ?? 0).toLocaleString("fr-FR")} FCFA`],
              ]).map(([k, v]) => <div key={k} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200"><p className="font-display text-2xl font-extrabold tabular-nums text-ink">{v}</p><p className="text-xs text-muted">{k}</p></div>)}
            </div>
          ) : null}
          {c.ab ? (
            <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Test de deux messages · {c.ab.percent} % testés · mesure : {AB_METRIC_LABEL[c.ab.metric] ?? c.ab.metric}</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {(["A", "B"] as const).map((k) => {
                  const r = c.ab![k];
                  const rate = r.sent ? Math.round((r.hits / r.sent) * 100) : 0;
                  const won = c.ab!.winner === k;
                  return (
                    <div key={k} className={"rounded-md p-3 ring-1 " + (won ? "bg-emerald-50 ring-emerald-300" : "ring-slate-200")}>
                      <p className="font-semibold text-ink">Message {k}{won ? " — retenu" : ""}</p>
                      <p className="font-display text-2xl font-extrabold tabular-nums text-ink">{rate} %</p>
                      <p className="text-xs text-muted">{r.hits.toLocaleString("fr-FR")} {AB_METRIC_LABEL[c.ab!.metric] ?? ""} sur {r.sent.toLocaleString("fr-FR")} envoyés</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted">{c.ab.winner ? `Le reste des destinataires reçoit le message ${c.ab.winner}.` : c.ab.decideAt ? `Choix du meilleur message : ${when(c.ab.decideAt)} (après l’envoi du groupe de test). À égalité, le message A est gardé.` : "Le test commence avec l’envoi."}</p>
              {c.abVariant ? <p className="mt-1 text-xs text-slate-700">Message B : {c.channel === "whatsapp" ? <>modèle <code>{c.abVariant.waTemplate}</code> · {(c.abVariant.waVars ?? []).join(" · ")}</> : <strong>{c.abVariant.subject}</strong>}</p> : null}
            </div>
          ) : null}
          {c.status === "sent" && c.followIf?.length ? <CampaignFollowUp id={c.id} channel={c.channel} options={c.followIf} counts={followCounts(c)} /> : null}
          {c.followUps?.length ? (
            <div className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Relances</p>
              <ul className="mt-1 space-y-1">{c.followUps.map((f) => <li key={f.id}><Link href={`/admin/centre-marketing/campagnes/${f.id}`} className="font-semibold text-brand-800 hover:underline">{f.name}</Link> <span className="text-xs text-muted">· {CHANNEL[f.channel as keyof typeof CHANNEL] ?? f.channel} · {(STATUS[f.status as keyof typeof STATUS] ?? STATUS.draft)[0]}</span></li>)}</ul>
            </div>
          ) : null}
          <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-xs text-muted">{CHANNEL[c.channel]} · lancée {when(c.startedAt)}{c.finishedAt ? ` · terminée ${when(c.finishedAt)}` : ""} · {pct} %</p>
          </div>
          <div className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Message</p>
            {c.channel === "whatsapp" ? <p className="mt-1">Modèle <code>{c.waTemplate}</code> ({c.waLanguage}) · variables : {c.waVars.join(" · ") || "aucune"}</p> : <><p className="mt-1 font-semibold">{c.subject}</p><p className="mt-1 whitespace-pre-line text-slate-700">{c.body}</p></>}
          </div>
          {c.listings?.length ? (
            <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Biens mis en avant</p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {c.listings.map((l) => (
                  <li key={l.id}><a href={l.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-md p-2 ring-1 ring-slate-200 hover:bg-slate-50">
                    {l.photo ? <img src={l.photo} alt="" className="h-12 w-16 shrink-0 rounded object-cover" /> : null}
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{l.title}</span><span className="block truncate text-xs text-muted">{[l.commune, l.price].filter(Boolean).join(" · ")}</span></span>
                  </a></li>
                ))}
              </ul>
            </div>
          ) : null}
          {c.errors.length ? (
            <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Échecs (20 premiers)</p>
              <ul className="mt-1 space-y-0.5 text-sm">{c.errors.map((e, i) => <li key={i}><span className="font-mono text-xs">{e.address}</span> — <span className="text-red-700">{e.error}</span></li>)}</ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Nombre de personnes visées par chaque relance (estimé depuis le suivi de la campagne). */
function followCounts(c: { counts: { sent: number; failed: number }; tracking?: { opened?: number; clicked?: number; read?: number; undelivered?: number } | null }) {
  const t = c.tracking ?? {};
  const sent = c.counts.sent;
  return {
    all: sent,
    ...(t.opened !== undefined ? { not_opened: Math.max(0, sent - (t.opened ?? 0)), not_clicked: Math.max(0, sent - (t.clicked ?? 0)) } : {}),
    ...(t.read !== undefined ? { not_read: Math.max(0, sent - (t.read ?? 0)), not_delivered: (t.undelivered ?? 0) + c.counts.failed } : {}),
  };
}
