"use client";

import { useState, useTransition } from "react";
import { runChecksAction, saveChecksAction, testChecksAction, type ChecksOverview } from "@/app/admin/centre-commercial/automatisations/actions";

const STATE: Record<string, [string, string]> = {
  sent: ["Sans réponse", "bg-slate-100 text-slate-700"],
  available: ["Toujours disponible", "bg-emerald-100 text-emerald-800"],
  taken: ["Déjà loué ou vendu", "bg-sky-100 text-sky-800"],
  failed: ["Échec", "bg-red-100 text-red-800"],
};
const date = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Vérification des annonces : un WhatsApp à deux boutons demande à l'annonceur si son annonce
 * est toujours disponible ; sa réponse met l'annonce à jour toute seule.
 */
export function ListingChecks({ initial }: { initial: ChecksOverview }) {
  const o = initial;
  const [s, setS] = useState(o.settings);
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const input = "w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm";
  const save = (p: Partial<typeof s>) => start(async () => {
    const r = await saveChecksAction({ ...s, ...p });
    if (r.ok) setS({ ...s, ...p });
    setMsg(r.ok ? { ok: true, text: "Réglages enregistrés." } : { ok: false, text: r.error ?? "Erreur" });
  });
  const answered = o.stats.available + o.stats.taken;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Chaque jour, les annonces en ligne depuis plus de {s.olderThanDays} jours (et pas vérifiées depuis {s.againDays} jours) reçoivent un WhatsApp : « Votre annonce est-elle toujours disponible ? » avec deux boutons.
        <strong> Toujours disponible</strong> la garde en ligne ; <strong>Déjà loué ou vendu</strong> la retire du site (l’annonceur peut la remettre depuis son espace). Une annonce par annonceur à la fois. Message de service : environ 2,5 FCFA.
      </p>
      {!o.template.ok ? <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{o.template.reason} Texte à faire approuver : Centre marketing › Canaux d’envoi, ligne « Vérification des annonces ».</p> : null}
      {!o.useOn ? <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">L’usage WhatsApp « Vérification des annonces » est éteint dans Canaux d’envoi.</p> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {([["À vérifier", o.waiting >= 500 ? "500 +" : o.waiting.toLocaleString("fr-FR")], ["Envoyés (30 j)", o.stats.sent], ["Toujours disponibles", o.stats.available], ["Loués ou vendus", o.stats.taken], ["Taux de réponse", o.stats.sent ? `${Math.round((answered / o.stats.sent) * 100)} %` : "—"]] as const).map(([k, v]) => (
          <div key={k} className="rounded-md bg-slate-50 p-3 ring-1 ring-slate-200"><p className="font-display text-xl font-extrabold tabular-nums text-ink">{typeof v === "number" ? v.toLocaleString("fr-FR") : v}</p><p className="text-xs text-muted">{k}</p></div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm">Modèle Meta<input value={s.template} onChange={(e) => setS({ ...s, template: e.target.value.trim() })} className={input + " font-mono"} /></label>
        <label className="text-sm">En ligne depuis plus de (jours)<input type="number" min={7} max={365} value={s.olderThanDays} onChange={(e) => setS({ ...s, olderThanDays: Number(e.target.value) })} className={input} /></label>
        <label className="text-sm">Messages au plus par jour<input type="number" min={1} max={1000} value={s.perDay} onChange={(e) => setS({ ...s, perDay: Number(e.target.value) })} className={input} /></label>
        <label className="text-sm">Heure d’envoi
          <select value={s.hour} onChange={(e) => setS({ ...s, hour: Number(e.target.value) })} className={input}>{Array.from({ length: 12 }, (_, i) => i + 8).map((h) => <option key={h} value={h}>{h} h</option>)}</select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={() => save({})} className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Enregistrer</button>
        <button type="button" disabled={pending || (!s.enabled && !o.template.ok)} onClick={() => { if (s.enabled || confirm(`Allumer l’envoi automatique ? Jusqu’à ${s.perDay} WhatsApp par jour, à ${s.hour} h.`)) save({ enabled: !s.enabled }); }}
          className={"rounded-md px-3 py-1.5 text-sm font-bold disabled:opacity-50 " + (s.enabled ? "bg-white text-red-700 ring-1 ring-red-200 hover:bg-red-50" : "bg-brand-700 text-white hover:bg-brand-800")}>{s.enabled ? "Éteindre l’envoi automatique" : "Allumer l’envoi automatique"}</button>
        <button type="button" disabled={pending || !o.template.ok || !o.waiting} onClick={() => { if (confirm(`Envoyer maintenant la vérification à ${Math.min(o.waiting, s.perDay)} annonceur(s) au plus ?`)) start(async () => setMsg(await runChecksAction())); }}
          className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Envoyer maintenant</button>
        <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + (s.enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700")}>{s.enabled ? `Allumé · chaque jour à ${s.hour} h` : "Éteint"}</span>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Essai sur votre numéro (l’annonce ne change pas)
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07 07 12 34 56" className={input + " block"} />
        </label>
        <button type="button" disabled={pending || !phone || !o.template.ok} onClick={() => start(async () => setMsg(await testChecksAction(phone)))} className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Envoyer l’essai</button>
      </div>
      {msg ? <p className={"rounded-md p-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}
      {o.recent.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-semibold">Annonce</th><th className="font-semibold">Envoyé</th><th className="font-semibold">Réponse</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {o.recent.map((r) => (
                <tr key={r.id}>
                  <td className="max-w-[260px] truncate py-1.5 text-ink" title={r.title}>{r.title}</td>
                  <td className="whitespace-nowrap text-xs text-muted">{date(r.createdAt)}</td>
                  <td><span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + STATE[r.status][1]} title={r.error ?? undefined}>{STATE[r.status][0]}</span>{r.answeredAt ? <span className="ml-1 text-xs text-muted">{date(r.answeredAt)}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
