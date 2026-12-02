"use client";

import { useState, useTransition } from "react";
import { markRefundDoneAction, retryRefundAction } from "@/app/admin/comptes/evenements/actions";

const SUITE: Record<string, string> = { EN_COURS: "Versement envoyé, en attente de l’opérateur.", REMBOURSE: "Remboursé.", ECHEC: "Nouvel échec : voir la note.", MANUEL: "Impossible en automatique : à faire à la main." };

/** Remboursement d'un client : relancer le versement automatique, ou noter qu'il a été fait à la main. */
export function RefundActions({ id, canRetry }: { id: string; canRetry: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm">
      {canRetry ? (
        <button type="button" disabled={pending} className="rounded-full px-3 py-1 font-semibold text-brand-800 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50"
          onClick={() => window.confirm("Renvoyer le remboursement sur le mobile money du client ? Vérifiez d’abord qu’il n’a pas déjà été remboursé autrement.") && start(async () => {
            const r = await retryRefundAction(id); setMsg(r.ok ? SUITE[r.error ?? ""] ?? "Relancé." : r.error ?? "Erreur");
          })}>Relancer le versement</button>
      ) : null}
      <button type="button" disabled={pending} className="rounded-full px-3 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
        onClick={() => {
          const ref = window.prompt("Remboursé à la main ? Référence du versement (numéro de transaction, virement…) :");
          if (ref !== null) start(async () => { const r = await markRefundDoneAction(id, ref); setMsg(r.ok ? "Noté comme remboursé." : r.error ?? "Erreur"); });
        }}>Noter remboursé à la main</button>
      {msg ? <span className="text-muted">{msg}</span> : null}
    </span>
  );
}
