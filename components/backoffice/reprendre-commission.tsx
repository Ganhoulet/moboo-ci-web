"use client";

import { useState, useTransition } from "react";
import { reprendreCommissionAction } from "@/app/admin/comptes/evenements/actions";

/** L'équipe a vérifié : le client est venu, la commission rendue est reprise au propriétaire. */
export function ReprendreCommission({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <span>
      <button type="button" disabled={pending} className="rounded-full px-3 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 disabled:opacity-50"
        onClick={() => window.confirm("Le client est bien venu ? La commission sera reprise dans le portefeuille du propriétaire.") && start(async () => {
          const r = await reprendreCommissionAction(id);
          setErr(r.ok ? null : r.error ?? "Reprise impossible.");
        })}>
        {pending ? "…" : "Le client est venu : reprendre la commission"}
      </button>
      {err ? <span className="block text-xs text-red-600">{err}</span> : null}
    </span>
  );
}
