"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { dealClients, inviteDealClient } from "@/app/mon-espace/realisations/actions";

export interface DealReviewTarget { id: string; title: string; transaction: string }

const input = "mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink";
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

/** « Demander l'avis du client » : il note le professionnel et dit si l'affaire a bien été faite. */
export function DealReviewDialog({ target, onClose, onDone }: { target: DealReviewTarget; onClose: () => void; onDone: (message: string, data: any) => void }) {
  const [clients, setClients] = useState<{ id: string; name: string; date: string }[] | null>(null);
  const [inquiryId, setInquiryId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  // Aucun client choisi d'avance : une invitation envoyée au mauvais client ne se rattrape pas.
  useEffect(() => { void dealClients(target.id).then(setClients).catch(() => setClients([])); }, [target.id]);

  const other = clients !== null && (!clients.length || inquiryId === "other");
  const ready = other ? !!name.trim() && !!(phone.trim() || email.trim()) : !!inquiryId;
  const send = () => start(async () => {
    setError("");
    const r = await inviteDealClient(target.id, other ? { name, phone: phone || undefined, email: email || undefined } : { inquiryId });
    if (!r.ok) { setError(r.error); return; }
    onDone(`Invitation envoyée par ${r.channelLabel ?? "message"}.${r.certified ? "" : " Ce client n’a pas de demande enregistrée sur Moboo : l’équipe vérifiera son avis avant de le publier."}`, r.data);
    onClose();
  });

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="deal-review-title" className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-3xl sm:p-6">
        <h2 id="deal-review-title" className="font-display text-xl font-extrabold text-ink">Demander l’avis du client</h2>
        <p className="mt-1 truncate text-sm text-muted">{target.title} · {target.transaction === "sale" ? "vendu" : "loué"}</p>
        <p className="mt-3 text-sm text-slate-600">Il reçoit un lien pour vous noter, sans créer de compte. S’il confirme l’affaire, votre profil affiche « Confirmée par le client ».</p>
        {clients === null ? <p className="mt-4 text-sm text-muted">Recherche de vos clients…</p> : null}
        {clients?.length ? (
          <label className="mt-4 block text-sm font-semibold text-ink">Quel client a conclu l’affaire ?
            <select value={inquiryId} onChange={(e) => setInquiryId(e.target.value)} className={input}>
              <option value="">Choisir…</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name} (demande du {day(c.date)})</option>)}
              <option value="other">Un autre client</option>
            </select>
          </label>
        ) : null}
        {other ? (
          <div className="mt-4 space-y-3">
            <label className="block text-sm font-semibold text-ink">Nom du client<input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Awa Koné" className={input} /></label>
            <label className="block text-sm font-semibold text-ink">Son téléphone<input inputMode="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} placeholder="07 00 00 00 00" className={input} /></label>
            <label className="block text-sm font-semibold text-ink">Son e-mail <span className="font-normal text-muted">(facultatif)</span><input type="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} placeholder="client@exemple.ci" className={input} /></label>
          </div>
        ) : null}
        {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink">Annuler</button>
          <button type="button" disabled={!ready || pending} onClick={send} className="flex-1 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">{pending ? "Envoi…" : "Envoyer"}</button>
        </div>
      </div>
    </div>, document.body);
}
