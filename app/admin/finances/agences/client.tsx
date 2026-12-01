"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { linkAgencyJekoAction, refreshAgencyJekoAction, reverseRentAction, setAgencyAccountAction, unlinkAgencyJekoAction } from "./actions";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => start(async () => {
    setErr(null);
    const r = await fn();
    if (r.ok) { after?.(); router.refresh(); } else setErr(r.error ?? "Action impossible.");
  });
  return { pending, err, run };
}

const METHODS = [["WAVE", "Wave"], ["ORANGE_MONEY", "Orange Money"], ["MTN_MOMO", "MTN MoMo"], ["MOOV_MONEY", "Moov Money"]] as const;
export const methodLabel = (m?: string | null) => METHODS.find(([k]) => k === m)?.[1] ?? m ?? "—";

/** Compte de réception de l'agence : affichage + modification. */
export function AccountEditor({ orgId, compte }: { orgId: string; compte: { method: string; number: string; name: string | null } | null }) {
  const { pending, err, run } = useRun();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState(compte?.method ?? "WAVE");
  const [number, setNumber] = useState(compte?.number ?? "");
  const [name, setName] = useState(compte?.name ?? "");
  if (!open) return (
    <div className="text-sm">
      {compte ? <p><span className="font-semibold text-ink">{methodLabel(compte.method)}</span> · {compte.number}{compte.name ? <span className="text-muted"> · {compte.name}</span> : null}</p>
        : <p className="font-semibold text-amber-700">Aucun compte de réception</p>}
      <button type="button" onClick={() => setOpen(true)} className="mt-1 text-xs font-semibold text-brand-800 hover:underline">{compte ? "Modifier" : "Renseigner"}</button>
    </div>
  );
  return (
    <form className="space-y-2 text-sm" onSubmit={(e) => { e.preventDefault(); run(() => setAgencyAccountAction(orgId, { method, number, name }), () => setOpen(false)); }}>
      <div className="flex flex-wrap gap-2">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="input w-auto py-1.5 text-sm">
          {METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="07 00 00 00 00" className="input w-40 py-1.5 text-sm" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Titulaire du compte" className="input w-44 py-1.5 text-sm" />
      </div>
      <div className="flex gap-3">
        <button disabled={pending} className="rounded-md bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Enregistrer</button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold text-muted hover:underline">Annuler</button>
      </div>
      {err ? <p className="text-xs text-red-600">{err}</p> : null}
    </form>
  );
}

const JEKO_STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "En attente d’approbation par l’agence", cls: "bg-amber-100 text-amber-800" },
  accepted: { label: "Approuvé, finalisation…", cls: "bg-sky-100 text-sky-800" },
  linked: { label: "Rattaché", cls: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Refusé par l’agence", cls: "bg-red-100 text-red-800" },
  expired: { label: "Demande expirée (7 jours)", cls: "bg-slate-100 text-slate-600" },
  error: { label: "Erreur", cls: "bg-red-100 text-red-800" },
};

/** Rattachement du compte Jèko de l'agence (Service Provider). */
export function JekoLink({ orgId, jeko, available }: { orgId: string; jeko: { status: string; phone: string; linkUrl: string | null; merchantName: string | null; error: string | null } | null; available: boolean }) {
  const { pending, err, run } = useRun();
  const [phone, setPhone] = useState(jeko?.phone ?? "");
  const st = jeko ? JEKO_STATUS[jeko.status] ?? JEKO_STATUS.error : null;
  if (!available && !jeko) return <p className="text-xs text-muted">Indisponible : clés « Service Provider » Jèko absentes sur le serveur.</p>;
  return (
    <div className="space-y-1.5 text-sm">
      {st ? <p><span className={"rounded px-2 py-0.5 text-xs font-bold " + st.cls}>{st.label}</span>{jeko?.merchantName ? <span className="ml-2 text-muted">{jeko.merchantName}</span> : null}</p> : null}
      {jeko?.status === "pending" && jeko.linkUrl ? (
        <p className="text-xs text-muted">Lien à envoyer à l’agence (s’ouvre dans l’application Jèko) :<br />
          <a href={jeko.linkUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-brand-800 hover:underline">{jeko.linkUrl}</a>
          <button type="button" onClick={() => navigator.clipboard?.writeText(jeko.linkUrl!)} className="ml-2 font-semibold text-brand-800 hover:underline">Copier</button>
        </p>
      ) : null}
      {jeko?.error ? <p className="text-xs text-red-600">{jeko.error}</p> : null}
      {!jeko || ["rejected", "expired"].includes(jeko.status) ? (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => linkAgencyJekoAction(orgId, phone)); }}>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Téléphone du propriétaire Jèko" className="input w-52 py-1.5 text-sm" />
          <button disabled={pending || !available} className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 disabled:opacity-50">Demander le rattachement</button>
        </form>
      ) : (
        <div className="flex gap-3">
          {jeko.status !== "linked" ? <button type="button" disabled={pending} onClick={() => run(() => refreshAgencyJekoAction(orgId))} className="text-xs font-semibold text-brand-800 hover:underline">Vérifier maintenant</button> : null}
          <button type="button" disabled={pending} onClick={() => window.confirm("Détacher ce compte Jèko ? Les loyers repasseront par le compte Moboo.") && run(() => unlinkAgencyJekoAction(orgId))} className="text-xs font-semibold text-red-600 hover:underline">Détacher</button>
        </div>
      )}
      {err ? <p className="text-xs text-red-600">{err}</p> : null}
    </div>
  );
}

/** Lancer / relancer le reversement d'un loyer. */
export function ReverseButton({ id, label = "Reverser" }: { id: number; label?: string }) {
  const { pending, err, run } = useRun();
  return (
    <span className="inline-flex flex-col items-end">
      <button type="button" disabled={pending} onClick={() => window.confirm("Envoyer maintenant ce loyer à l’agence ? L’argent part réellement.") && run(() => reverseRentAction(id))}
        className="text-xs font-semibold text-brand-800 hover:underline disabled:opacity-40">{pending ? "Envoi…" : label}</button>
      {err ? <span className="text-[11px] text-red-600">{err}</span> : null}
    </span>
  );
}
