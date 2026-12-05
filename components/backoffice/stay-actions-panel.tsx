"use client";

import { useState, useTransition } from "react";
import { cancelStayAction, recordArrivalAction, remindHostAction } from "@/app/admin/reservations/stay-actions";

/** Actions de l'équipe sur une réservation de séjour : relancer l'hôte, annuler une demande non payée, enregistrer l'arrivée. */
export function StayActionsPanel({ id, actions }: { id: string; actions: { remindHost: boolean; cancel: boolean; arrival: boolean } }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const run = (fn: () => Promise<{ ok: true; info?: string } | { ok: false; error: string }>) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: r.info ?? "C’est fait." } : { ok: false, text: r.error });
  });
  if (!actions.remindHost && !actions.cancel && !actions.arrival) return <p className="text-sm text-muted">Aucune action à faire sur cette réservation.</p>;

  return (
    <div className="space-y-4">
      {actions.remindHost ? (
        <div>
          <button disabled={pending} onClick={() => run(() => remindHostAction(id))} className="rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Relancer l’hôte maintenant</button>
          <p className="mt-1 text-xs text-muted">WhatsApp, SMS et e-mail selon les réglages. Si tout est déjà parti, appelez-le.</p>
        </div>
      ) : null}
      {actions.arrival ? (
        <div>
          <label className="block text-sm font-semibold text-ink">Enregistrer l’arrivée (l’hôte vous dicte le code du voyageur)</label>
          <div className="mt-1 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" placeholder="Code à 6 chiffres" className="w-40 rounded-md border-slate-300 text-sm" />
            <button disabled={pending || code.replace(/\D/g, "").length < 4} onClick={() => run(() => recordArrivalAction(id, code))} className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Valider l’arrivée</button>
          </div>
        </div>
      ) : null}
      {actions.cancel ? (
        <div>
          <label className="block text-sm font-semibold text-ink">Annuler la demande (le voyageur n’a rien payé)</label>
          <div className="mt-1 flex flex-wrap gap-2">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motif envoyé au voyageur" className="w-80 rounded-md border-slate-300 text-sm" />
            <button disabled={pending || reason.trim().length < 5} onClick={() => { if (confirm("Annuler cette demande ? Le voyageur sera prévenu.")) run(() => cancelStayAction(id, reason)); }} className="rounded-md bg-rose-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Annuler la demande</button>
          </div>
        </div>
      ) : null}
      {msg ? <p className={"rounded-md px-3 py-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800")}>{msg.text}</p> : null}
    </div>
  );
}
