"use client";

import { useState, useTransition } from "react";
import { getWaHealthAction, subscribeWaReceiptsAction, type WaHealthView } from "@/app/admin/centre-marketing/canaux/actions";

const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** « Vérifier WhatsApp » : demande à Meta si le numéro peut vraiment envoyer, et dit quoi corriger. */
export function WhatsappHealth() {
  const [h, setH] = useState<WaHealthView | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const check = () => start(async () => {
    setMsg(null);
    const r = await getWaHealthAction();
    if (r.ok && r.health) setH(r.health); else setMsg({ ok: false, t: r.error ?? "Vérification impossible." });
  });
  const subscribe = () => start(async () => {
    const r = await subscribeWaReceiptsAction();
    if (r.health) setH(r.health);
    setMsg({ ok: r.ok, t: r.ok ? "Accusés de réception activés." : r.error ?? "Activation impossible." });
  });

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <h3 className="font-display font-bold text-ink">Est-ce que WhatsApp marche ?</h3>
      <p className="text-sm text-muted">Moboo demande à Meta si votre numéro peut envoyer des messages, et vous dit quoi corriger.</p>
      <button type="button" disabled={pending} onClick={check} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{pending ? "Vérification…" : "Vérifier WhatsApp"}</button>
      {msg ? <p role="status" className={"rounded-md px-3 py-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>{msg.t}</p> : null}
      {h ? (
        <div className="space-y-2">
          <p className={"rounded-md px-3 py-2 text-sm font-semibold " + (!h.ok ? "bg-red-50 text-red-700" : h.problems.length ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700")}>
            {!h.ok ? "Les messages ne peuvent pas partir. À corriger :" : h.problems.length ? "L’envoi est possible, mais il reste des points à régler :" : "Tout est bon : Meta autorise l’envoi."}
          </p>
          {h.problems.map((p, i) => (
            <div key={i} className="rounded-md p-3 ring-1 ring-slate-200">
              <p className="text-sm font-semibold text-ink"><span className={"mr-2 rounded px-1.5 py-0.5 text-[11px] font-semibold " + (p.level === "block" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800")}>{p.where}</span>{p.what}</p>
              {p.fix ? <p className="mt-1 text-sm text-slate-700">{p.fix}</p> : null}
              {p.meta ? <p className="mt-1 break-words text-xs text-muted">Texte de Meta : {p.meta}</p> : null}
            </div>
          ))}
          {h.receipts.subscribed === false ? (
            <button type="button" disabled={pending} onClick={subscribe} className="rounded-md bg-white px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Activer les accusés de réception</button>
          ) : null}
          <p className="text-xs text-muted">
            {h.phone ? <>Numéro {h.phone.number || "—"} · nom « {h.phone.name || "—"} » · </> : null}
            {h.receipts.lastAt ? `dernier signal reçu de Meta : ${when(h.receipts.lastAt)}` : "aucun signal reçu de Meta depuis le dernier redémarrage du serveur"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
