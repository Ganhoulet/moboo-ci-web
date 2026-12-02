"use client";

import { useState, useTransition } from "react";
import { AD_SECTORS } from "@/lib/accounts";
import { SLOT_SHORT } from "@/lib/ad-slots";
import { updateAdLeadAction, type AdLead } from "@/app/admin/comptes/publicite/actions";

const STATUS: Record<AdLead["status"], [string, string]> = {
  new: ["À rappeler", "bg-amber-50 text-amber-800 ring-amber-200"],
  contacted: ["Contacté", "bg-sky-50 text-sky-800 ring-sky-200"],
  won: ["Signé", "bg-emerald-50 text-emerald-800 ring-emerald-200"],
  lost: ["Sans suite", "bg-slate-100 text-slate-600 ring-slate-200"],
};
const wa = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "225");

/** File des demandes « Être rappelé » : appeler, noter, passer au statut suivant. */
export function AdLeads({ items }: { items: AdLead[] }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  if (!items.length) return <p className="rounded-lg bg-white p-4 text-sm text-muted ring-1 ring-slate-200">Aucune demande pour le moment.</p>;
  const act = (id: string, status: string, note?: string) => start(async () => { const r = await updateAdLeadAction(id, status, note); setErr(r.ok ? null : r.error ?? "Erreur"); });
  return (
    <div className="space-y-2">
      {err ? <p className="text-sm text-red-700">{err}</p> : null}
      {items.map((l) => (
        <div key={l.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-ink">{l.company} <span className={"ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 " + STATUS[l.status][1]}>{STATUS[l.status][0]}</span></p>
            <p className="text-slate-700">{l.name} · <a href={`tel:${l.phone}`} className="font-semibold text-brand-800 hover:underline">{l.phone}</a>{l.email ? <> · <a href={`mailto:${l.email}`} className="text-brand-800 hover:underline">{l.email}</a></> : null}</p>
            <p className="text-xs text-muted">
              {AD_SECTORS.find((s) => s.key === l.sector)?.label ?? "Secteur non précisé"} · {l.budget ?? "budget non précisé"}
              {l.slots.length ? ` · ${l.slots.map((s) => SLOT_SHORT[s] ?? s).join(", ")}` : ""} · {new Date(l.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </p>
            {l.message ? <p className="mt-1 whitespace-pre-line text-slate-700">« {l.message} »</p> : null}
            {l.note ? <p className="mt-1 text-xs text-slate-600">Note : {l.note}</p> : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <a href={`https://wa.me/${wa(l.phone)}`} target="_blank" rel="noopener noreferrer" className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50">WhatsApp</a>
            {(["contacted", "won", "lost"] as const).filter((s) => s !== l.status).map((s) => (
              <button key={s} type="button" disabled={pending} onClick={() => act(l.id, s)} className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">{STATUS[s][0]}</button>
            ))}
            <button type="button" disabled={pending} onClick={() => { const n = window.prompt("Note (visible par l’équipe) :", l.note ?? ""); if (n !== null) act(l.id, l.status, n); }} className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Note</button>
          </div>
        </div>
      ))}
    </div>
  );
}
