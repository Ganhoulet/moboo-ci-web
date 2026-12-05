"use client";

import { useState, useTransition } from "react";
import { setPayModeAction } from "@/app/mon-espace/reservations/actions";

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

/**
 * Séjour accepté : payer l'acompte (le reste sur place) ou tout en ligne. Visible seulement
 * quand l'équipe a activé « Tout payer en ligne » dans le back-office.
 */
export function PayModeChoice({ bookingKey, mode, total, depositDefault, label }: { bookingKey: string; mode: "deposit" | "full"; total: number; depositDefault: number | null; label?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const choose = (m: "deposit" | "full") => start(async () => {
    setError(null);
    const r = await setPayModeAction(bookingKey, m);
    if (!r.ok) return setError(r.error);
    if (r.paymentUrl) window.location.href = r.paymentUrl;
  });
  const opt = (m: "deposit" | "full", title: string, sub: string) => (
    <button type="button" disabled={pending} onClick={() => choose(m)}
      className={"flex-1 rounded-lg p-3 text-left text-sm ring-1 disabled:opacity-60 " + (mode === m ? "bg-brand-50 ring-brand-400" : "bg-white ring-slate-200 hover:ring-brand-300")}>
      <span className="block font-semibold text-ink">{title}</span>
      <span className="block text-xs text-muted">{sub}</span>
    </button>
  );
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-ink">Comment voulez-vous payer ?</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {opt("deposit", depositDefault != null ? `Acompte maintenant : ${fcfa(depositDefault)}` : "Payer seulement l’acompte", depositDefault != null ? `Le reste (${fcfa(Math.max(0, total - depositDefault))}) se paie sur place.` : "Le reste se paie sur place.")}
        {opt("full", `Tout payer en ligne : ${fcfa(total)}`, label || "Rien à payer sur place. Moboo garde l’argent jusqu’à votre arrivée.")}
      </div>
      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
    </div>
  );
}
