"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

/** Le visiteur prévient le propriétaire qu'il arrive, ou annule sa visite. */
export function VisitActions({ token, enRoute, peutPrevenir, peutAnnuler }: { token: string; enRoute: boolean; peutPrevenir: boolean; peutAnnuler: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const agir = (action: "arrive" | "annuler") => start(async () => {
    setErr(null);
    try {
      const r = await fetch(`${API_URL}/marketplace/visite/${encodeURIComponent(token)}/${action}`, { method: "POST" });
      if (r.ok) return router.refresh();
      const d = await r.json().catch(() => null);
      setErr(d?.error?.message ?? (typeof d?.message === "string" ? d.message : "Action impossible."));
    } catch { setErr("Connexion impossible. Réessayez."); }
  });
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        {peutPrevenir ? <button type="button" disabled={pending} onClick={() => agir("arrive")} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50">J’arrive</button> : null}
        {enRoute ? <p className="text-sm font-semibold text-green-800">Le propriétaire sait que vous arrivez.</p> : null}
        {peutAnnuler ? <button type="button" disabled={pending} onClick={() => window.confirm("Annuler cette visite ?") && agir("annuler")} className="rounded-full px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">Annuler la visite</button> : null}
      </div>
      {err ? <p className="mt-2 text-sm font-semibold text-red-600">{err}</p> : null}
    </div>
  );
}
