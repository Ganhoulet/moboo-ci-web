"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markHostPayoutPaidAction, sendHostPayoutAction, unblockHostPayoutAction } from "./actions";

const btn = "rounded-md px-3 py-1.5 text-xs font-semibold ring-1 disabled:opacity-40";

/** Gestes de l'équipe sur un retrait : chacun demande une confirmation, car l'argent est réel. */
export function PayoutActions({ id, status, amount, host }: { id: string; status: "PROCESSING" | "REVIEW" | "PENDING"; amount: string; host: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => start(async () => {
    setMsg(null);
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: done } : { ok: false, text: r.error || "Action impossible." });
    if (r.ok) router.refresh();
  });

  const unblock = () => window.confirm(`Avez-vous vérifié dans l’espace Jèko qu’aucun transfert de ${amount} n’est parti vers ${host} ?\n\nLe montant redeviendra disponible et l’hôte pourra le redemander.`)
    && run(() => unblockHostPayoutAction(id), "Montant remis disponible.");
  const send = () => window.confirm(`Envoyer maintenant ${amount} à ${host} ? L’argent part réellement.`)
    && run(() => sendHostPayoutAction(id), "Versement envoyé au prestataire.");
  const paid = () => {
    const ref = window.prompt(`Vous avez déjà envoyé ${amount} à ${host} à la main ?\n\nSaisissez la référence du transfert (ou laissez vide), puis validez. Ce montant ne sera plus jamais versé.`);
    if (ref !== null) run(() => markHostPayoutPaidAction(id, ref), "Versement marqué payé.");
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap justify-end gap-2">
        {status === "PROCESSING" ? <button type="button" disabled={pending} onClick={unblock} className={btn + " bg-amber-50 text-amber-900 ring-amber-300"}>Débloquer</button> : null}
        {status !== "PROCESSING" ? <button type="button" disabled={pending} onClick={send} className={btn + " bg-brand-800 text-white ring-brand-800"}>Verser maintenant</button> : null}
        <button type="button" disabled={pending} onClick={paid} className={btn + " bg-white text-ink ring-slate-300"}>Marquer payé à la main</button>
      </div>
      {pending ? <span className="text-[11px] text-muted">En cours…</span> : null}
      {msg ? <span className={"max-w-xs text-right text-[11px] " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</span> : null}
    </div>
  );
}
