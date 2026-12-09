"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { sendOcAction } from "@/app/admin/moderation/confirmation/actions";
import { OC_CHANNELS, OC_LEVEL, OC_STATUS, fmtDate, type OcChannel, type OcRow, type OcSendResult } from "@/lib/owner-confirm";

/**
 * Recensement : cases à cocher, envoi de la demande à une personne ou à une sélection.
 * WhatsApp « à la main » : les messages sont préparés et s'ouvrent un par un (« à la file »).
 */
export function OwnerConfirmTable({ rows, defaultChannel, channels }: { rows: OcRow[]; defaultChannel: OcChannel; channels: Record<string, boolean> }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<OcChannel>(defaultChannel);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ sent: number; failed: number; results: OcSendResult[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState(0);
  const [pending, start] = useTransition();
  const all = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const chosen = useMemo(() => rows.filter((r) => sel.has(r.id)), [rows, sel]);
  const ready = (c: OcChannel) => (c === "whatsapp_manual" ? true : !!channels[c]);
  const waQueue = result?.results.filter((r) => r.ok && r.wa) ?? [];

  const send = () => {
    setError(null);
    start(async () => {
      const r = await sendOcAction(chosen.map((x) => x.id), channel);
      setConfirming(false);
      if (!r.ok) { setError(r.error ?? "Envoi impossible."); return; }
      setResult({ sent: r.sent ?? 0, failed: r.failed ?? 0, results: r.results ?? [] });
      setQueue(0);
      setSel(new Set());
    });
  };

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 text-sm shadow-sm ring-1 ring-slate-200">
        <span className="font-semibold">{sel.size ? `${sel.size} sélectionné(s)` : "Cochez des annonceurs pour leur envoyer la demande"}</span>
        <select value={channel} onChange={(e) => setChannel(e.target.value as OcChannel)} className="input w-auto py-1.5 text-sm" aria-label="Canal d’envoi">
          {OC_CHANNELS.map(([k, l]) => <option key={k} value={k} disabled={!ready(k)}>{l}{ready(k) ? "" : " (non branché)"}</option>)}
        </select>
        <button type="button" disabled={!sel.size || pending} onClick={() => setConfirming(true)}
          className="rounded-md bg-brand-700 px-3 py-1.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-40">
          {channel === "whatsapp_manual" ? "Préparer les messages" : "Envoyer la demande"}
        </button>
        {sel.size ? <button type="button" onClick={() => setSel(new Set())} className="text-xs font-semibold text-slate-500 hover:underline">Tout décocher</button> : null}
      </div>

      {confirming ? (
        <div className="rounded-lg bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
          <p className="font-semibold text-ink">
            {channel === "whatsapp_manual"
              ? `Préparer ${chosen.length} message(s) WhatsApp ? Rien ne part tout seul : vous les ouvrirez un par un.`
              : `Envoyer la demande à ${chosen.length} annonceur(s) par ${OC_CHANNELS.find(([k]) => k === channel)?.[1]} ? Le délai de réponse commence aujourd’hui.`}
          </p>
          <p className="mt-1 text-xs text-muted">Avant un envoi en nombre, faites d’abord un essai sur votre propre numéro (onglet Réglages).</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={send} disabled={pending} className="rounded-md bg-brand-700 px-3 py-1.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{pending ? "Envoi…" : "Oui, continuer"}</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300">Annuler</button>
          </div>
        </div>
      ) : null}
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{error}</p> : null}

      {result ? (
        <div className="space-y-2 rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold text-ink">{result.sent} demande(s) {waQueue.length ? "préparée(s)" : "envoyée(s)"}{result.failed ? `, ${result.failed} non envoyée(s)` : ""}.</p>
          {waQueue.length ? (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-emerald-50 p-3 ring-1 ring-emerald-200">
              <span>WhatsApp à la file : {Math.min(queue, waQueue.length)} / {waQueue.length} ouvert(s).</span>
              {queue < waQueue.length ? (
                <a href={waQueue[queue].wa} target="_blank" rel="noopener noreferrer" onClick={() => setQueue((q) => q + 1)}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700">
                  Ouvrir WhatsApp pour {waQueue[queue].name} →
                </a>
              ) : <span className="font-semibold text-emerald-800">Terminé ✓</span>}
            </div>
          ) : null}
          {result.results.filter((r) => !r.ok).map((r) => <p key={r.id} className="text-xs text-red-700">{r.name} ({r.phone}) : {r.reason}</p>)}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[1080px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2"><input type="checkbox" aria-label="Tout cocher" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} /></th>
              <th className="px-3 py-2">Annonceur</th>
              <th className="px-3 py-2">Biens</th>
              <th className="px-3 py-2">Origine</th>
              <th className="px-3 py-2">Connexion</th>
              <th className="px-3 py-2">Suspicion</th>
              <th className="px-3 py-2">Confirmation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const [sl, sc] = OC_STATUS[r.status] ?? OC_STATUS.todo;
              const [ll, lc] = OC_LEVEL[r.level] ?? OC_LEVEL.faible;
              return (
                <tr key={r.id} className={"border-t border-slate-100 align-top " + (sel.has(r.id) ? "bg-brand-50/50" : "")}>
                  <td className="px-3 py-3"><input type="checkbox" aria-label={`Choisir ${r.name}`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} /></td>
                  <td className="px-3 py-3">
                    <Link href={`/admin/moderation/confirmation/${r.id}`} className="font-semibold text-ink hover:underline">{r.name || r.phone}</Link>
                    <p className="text-xs text-muted">{r.phone}{r.email ? ` · ${r.email}` : ""}</p>
                    <p className="text-xs text-slate-500">{r.categoryLabels.join(", ") || "—"}</p>
                  </td>
                  <td className="px-3 py-3 font-display text-lg font-bold tabular-nums">{r.listings}</td>
                  <td className="px-3 py-3 text-xs">
                    <p className="font-semibold text-ink">{r.originLabel}</p>
                    {r.createdByName ? <Link href={`/admin/moderation/confirmation?seller=${r.createdBy}`} className="text-brand-700 hover:underline">par {r.createdByName}</Link> : null}
                    <p className="text-muted">{fmtDate(r.originAt)}</p>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    <p>{r.lastLoginAt ? `Dernière : ${fmtDate(r.lastLoginAt)}` : <span className="font-semibold text-red-700">Jamais connecté</span>}</p>
                    <p className={r.phoneVerified ? "text-emerald-700" : "text-slate-500"}>{r.phoneVerified ? "Numéro vérifié" : "Numéro jamais vérifié"}</p>
                    {r.complaints ? <p className="font-semibold text-red-700">{r.complaints} plainte(s)</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-display text-xl font-extrabold tabular-nums">{r.score}</p>
                    <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + lc}>{ll}</span>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + sc}>{sl}</span>
                    {r.sentAt ? <p className="mt-1 text-muted">Envoyé le {fmtDate(r.sentAt)}{r.sentCount > 1 ? ` (${r.sentCount}×)` : ""}</p> : null}
                    {r.status === "sent" && r.deadlineAt ? <p className="text-muted">Réponse attendue avant le {fmtDate(r.deadlineAt)}</p> : null}
                  </td>
                </tr>
              );
            })}
            {!rows.length ? <tr><td colSpan={7} className="p-6 text-center text-muted">Aucun annonceur avec ces filtres. Si la liste est vide, lancez « Mettre à jour le recensement ».</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
