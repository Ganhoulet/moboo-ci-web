"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  leaveUserAgencyAction, setUserAgencyAction, setUserManagerAction, type AccountManagerOption, type UserLinks,
} from "@/app/admin/backoffice-actions";

/** Fiche utilisateur → Rattachements : account manager (portefeuille), agence, membres d'agence. */
export function UserLinksPanel({ id, links, managers, canAssign }: { id: string; links: UserLinks | null; managers: AccountManagerOption[]; canAssign: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [agency, setAgency] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error ?? "Action impossible." });
      if (r.ok) { setAgency(""); router.refresh(); }
    });
  if (!links) return <p className="text-sm text-muted">Rattachements indisponibles.</p>;
  const label = "block text-xs font-semibold uppercase tracking-wide text-muted";

  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className={label}>Account manager</p>
        {canAssign && managers.length ? (
          <select disabled={pending} value={links.manager?.id ?? ""} aria-label="Account manager"
            onChange={(e) => run(() => setUserManagerAction(id, e.target.value || null), e.target.value ? "Compte affecté au portefeuille." : "Compte retiré du portefeuille.")}
            className="input mt-1 text-sm">
            <option value="">— Aucun —</option>
            {links.manager && !managers.some((m) => m.id === links.manager!.id) ? <option value={links.manager.id}>{links.manager.name}</option> : null}
            {managers.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.accounts})</option>)}
          </select>
        ) : <p className="mt-0.5 text-slate-700">{links.manager?.name ?? "Aucun"}</p>}
      </div>

      {links.canJoinAgency || links.agency ? (
        <div>
          <p className={label}>Agence</p>
          {links.agency ? (
            <p className="mt-0.5 flex items-center justify-between gap-2">
              <Link href={`/admin/utilisateurs/${links.agency.id}`} className="font-semibold text-brand-800 hover:underline">{links.agency.name}</Link>
              {canAssign ? <button type="button" disabled={pending} className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                onClick={() => window.confirm(`Retirer ce compte de l’agence ${links.agency!.name} ?`) && run(() => leaveUserAgencyAction(id), "Retiré de l’agence.")}>Retirer</button> : null}
            </p>
          ) : <p className="mt-0.5 text-slate-700">Aucune</p>}
          {canAssign && links.canJoinAgency ? (
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (agency.trim()) run(() => setUserAgencyAction(id, agency.trim()), "Rattaché à l’agence."); }}>
              <input value={agency} onChange={(e) => setAgency(e.target.value)} placeholder="N° ou @identifiant de l’agence" aria-label="Agence à rattacher" className="input min-w-0 flex-1 text-sm" />
              <button disabled={pending || !agency.trim()} className="shrink-0 rounded-md border border-brand-700 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-50">{links.agency ? "Déplacer" : "Rattacher"}</button>
            </form>
          ) : null}
        </div>
      ) : null}

      {links.members.length ? (
        <div>
          <p className={label}>Membres de l’agence ({links.members.length})</p>
          <ul className="mt-1 space-y-1">
            {links.members.map((m) => (
              <li key={m.id} className="flex justify-between gap-2">
                {m.accountId ? <Link href={`/admin/utilisateurs/${m.accountId}`} className="truncate text-brand-800 hover:underline">{m.name}</Link> : <span className="truncate">{m.name}</span>}
                <span className="shrink-0 text-xs text-muted">{m.role}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {msg ? <p className={"font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null}
    </div>
  );
}
