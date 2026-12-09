"use client";

import { useState, useTransition } from "react";
import { ocRowAction, sendOcAction } from "@/app/admin/moderation/confirmation/actions";
import { OC_CHANNELS, type OcChannel } from "@/lib/owner-confirm";

/** Fiche d'un annonceur : envoyer la demande, confirmer, masquer, remettre en ligne, note. */
export function OwnerConfirmActions({ id, status, hasHidden, channels }: { id: string; status: string; hasHidden: boolean; channels: Record<string, boolean> }) {
  const [channel, setChannel] = useState<OcChannel>("whatsapp_manual");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string; wa?: string } | null>(null);
  const [ask, setAsk] = useState<null | "hide" | "restore">(null);
  const [pending, start] = useTransition();
  const done = ["confirmed", "refused", "partial", "hidden"].includes(status);

  const run = (a: "hide" | "restore" | "confirm" | "note", ok: string) => start(async () => {
    const r = await ocRowAction(id, a, text || undefined);
    setAsk(null);
    setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error ?? "Action impossible." });
    if (r.ok) setText("");
  });
  const send = () => start(async () => {
    const r = await sendOcAction([id], channel, done);
    const x = r.results?.[0];
    setMsg(r.ok && x?.ok ? { ok: true, text: x.wa ? "Message préparé : ouvrez WhatsApp pour l’envoyer." : "Demande envoyée.", wa: x.wa } : { ok: false, text: x?.reason ?? r.error ?? "Envoi impossible." });
  });

  return (
    <div className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-display text-lg font-bold text-ink">Actions</h2>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select value={channel} onChange={(e) => setChannel(e.target.value as OcChannel)} className="input w-auto py-1.5 text-sm" aria-label="Canal">
          {OC_CHANNELS.map(([k, l]) => <option key={k} value={k} disabled={k !== "whatsapp_manual" && !channels[k]}>{l}</option>)}
        </select>
        <button type="button" onClick={send} disabled={pending} className="rounded-md bg-brand-700 px-3 py-1.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{status === "todo" ? "Envoyer la demande" : "Renvoyer la demande"}</button>
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="input text-sm" placeholder="Motif ou note (facultatif pour masquer / confirmer, obligatoire pour une note)" />
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => run("confirm", "Annonceur marqué confirmé.")} disabled={pending} className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Marquer confirmé (appel, visite…)</button>
        <button type="button" onClick={() => setAsk("hide")} disabled={pending} className="rounded-md bg-slate-800 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Masquer (quarantaine)</button>
        {hasHidden ? <button type="button" onClick={() => setAsk("restore")} disabled={pending} className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300 disabled:opacity-50">Remettre en ligne</button> : null}
        <button type="button" onClick={() => run("note", "Note ajoutée.")} disabled={pending || !text.trim()} className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300 disabled:opacity-50">Ajouter la note</button>
      </div>
      {ask ? (
        <div className="rounded-md bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
          <p className="font-semibold">{ask === "hide" ? "Masquer toutes ses annonces et suspendre son compte ? Rien n’est supprimé : vous pourrez tout remettre en ligne." : "Remettre en ligne tout ce qui a été masqué pour cet annonceur ?"}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => run(ask, ask === "hide" ? "Annonces masquées, compte en quarantaine." : "Tout est remis en ligne.")} className="rounded-md bg-brand-700 px-3 py-1.5 font-semibold text-white">Oui</button>
            <button type="button" onClick={() => setAsk(null)} className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300">Annuler</button>
          </div>
        </div>
      ) : null}
      {msg ? <p className={"text-sm " + (msg.ok ? "text-emerald-700" : "text-red-700")}>{msg.text} {msg.wa ? <a href={msg.wa} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Ouvrir WhatsApp →</a> : null}</p> : null}
    </div>
  );
}
