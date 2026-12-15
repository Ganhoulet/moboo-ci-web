"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { followUpAction, type FollowIf } from "@/app/admin/centre-marketing/campagnes/actions";
import { FOLLOW_LABEL } from "@/lib/campaign-follow";

const CHANNELS: [string, string][] = [["email", "E-mail"], ["whatsapp", "WhatsApp"], ["sms", "SMS"]];

/** Relancer une campagne envoyée : brouillon visant ceux qui n'ont pas réagi, par le canal choisi. */
export function CampaignFollowUp({ id, channel, options, counts }: { id: string; channel: string; options: FollowIf[]; counts: Partial<Record<FollowIf, number>> }) {
  const router = useRouter();
  const [cond, setCond] = useState<FollowIf>(options[0]);
  const [to, setTo] = useState(channel === "email" ? "whatsapp" : channel === "whatsapp" ? "sms" : channel);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const sel = "rounded-md border border-slate-300 px-2 py-1.5 text-sm";
  return (
    <div className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div>
        <p className="font-display font-bold text-ink">Relancer</p>
        <p className="text-xs text-muted">Crée un brouillon pour les personnes qui n’ont pas réagi. Le moins cher d’abord : e-mail, puis WhatsApp ou SMS seulement pour les autres. Rien ne part avant que vous ayez relu et envoyé.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Personnes qui
          <select value={cond} onChange={(e) => setCond(e.target.value as FollowIf)} className={sel + " block"}>
            {options.map((o) => <option key={o} value={o}>{FOLLOW_LABEL[o]}{counts[o] !== undefined ? ` (${counts[o]!.toLocaleString("fr-FR")})` : ""}</option>)}
          </select>
        </label>
        <label className="text-sm">Par
          <select value={to} onChange={(e) => setTo(e.target.value)} className={sel + " block"}>
            {CHANNELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <button type="button" disabled={pending} onClick={() => start(async () => { setError(""); const r = await followUpAction(id, to, cond); if (r.id) router.push(`/admin/centre-marketing/campagnes/${r.id}`); else setError(r.error ?? "Erreur"); })}
          className="rounded-md bg-brand-700 px-3 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50">Préparer la relance</button>
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
