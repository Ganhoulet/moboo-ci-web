"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { dealPartners, markListing } from "@/app/mon-espace/realisations/actions";

type By = "me" | "shared" | "other";
export interface ClosedTarget { id: string; title: string; transaction: "rent" | "sale" }

const input = "mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink";

/** « Qui a conclu l'affaire ? » : seules les affaires où le pro a participé comptent sur son profil. */
export function ClosedDialog({ target, onClose, onDone }: { target: ClosedTarget; onClose: () => void; onDone?: (message: string, data: any) => void }) {
  const word = target.transaction === "sale" ? "vendu" : "loué";
  const [by, setBy] = useState<By | null>(null);
  const [partners, setPartners] = useState<{ id: string; name: string }[]>([]);
  const [partnerId, setPartnerId] = useState("");
  const [ref, setRef] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  useEffect(() => {
    if (by === "shared") void dealPartners(target.id).then((p) => { setPartners(p); setPartnerId((v) => v || p[0]?.id || ""); });
  }, [by, target.id]);

  const save = () => start(async () => {
    setError("");
    const r = await markListing(target.id, {
      by, transaction: target.transaction, ...(by !== "other" && Number(price) ? { price: Number(price) } : {}),
      ...(by === "shared" ? (partnerId ? { partnerId } : { partnerRef: ref }) : {}),
    });
    if (!r.ok) { setError(r.error); return; }
    onDone?.(by === "other" ? `« ${target.title} » est marqué ${word}. L’affaire ne compte pas sur votre profil.`
      : by === "shared" && (partnerId || ref.trim()) ? `« ${target.title} » est marqué ${word} et compte pour vous. Si votre confrère a un compte pro Moboo, il doit confirmer pour que l’affaire compte aussi pour lui.`
      : `Bravo ! « ${target.title} » est marqué ${word} et s’ajoute à votre profil.${(r.data as any)?.canInvite ? " Dans « Vendus et loués », demandez l’avis du client pour la faire confirmer." : ""}`, r.data);
    onClose();
  });

  const options: { k: By; t: string; s: string }[] = [
    { k: "me", t: "Moi", s: "L’affaire s’ajoute à votre profil." },
    { k: "shared", t: "Moi, avec un confrère", s: "Elle compte pour vous deux, après sa confirmation." },
    { k: "other", t: "Quelqu’un d’autre", s: "Un autre agent ou le propriétaire. Le bien est retiré, sans compter pour vous." },
  ];
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="closed-title" className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-3xl sm:p-6">
        <h2 id="closed-title" className="font-display text-xl font-extrabold text-ink">Qui a conclu l’affaire ?</h2>
        <p className="mt-1 truncate text-sm text-muted">{target.title} · {word}</p>
        <div className="mt-4 space-y-2">
          {options.map((o) => (
            <label key={o.k} className={"flex cursor-pointer gap-3 rounded-2xl border p-3.5 " + (by === o.k ? "border-ink bg-slate-50" : "border-slate-200 hover:bg-slate-50")}>
              <input type="radio" name="closed-by" checked={by === o.k} onChange={() => setBy(o.k)} className="mt-1 h-4 w-4 accent-ink" />
              <span><span className="block text-sm font-bold text-ink">{o.t}</span><span className="block text-xs text-muted">{o.s}</span></span>
            </label>
          ))}
        </div>
        {by === "shared" ? (
          <div className="mt-4 space-y-3">
            {partners.length ? (
              <label className="block text-sm font-semibold text-ink">Votre confrère
                <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className={input}>
                  {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  <option value="">Un autre confrère</option>
                </select>
              </label>
            ) : null}
            {!partnerId ? (
              <label className="block text-sm font-semibold text-ink">Son téléphone ou son identifiant Moboo <span className="font-normal text-muted">(facultatif)</span>
                <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="07 00 00 00 00" className={input} />
              </label>
            ) : null}
          </div>
        ) : null}
        {by && by !== "other" ? (
          <label className="mt-4 block text-sm font-semibold text-ink">{target.transaction === "sale" ? "Prix de vente final" : "Loyer final par mois"} <span className="font-normal text-muted">(FCFA, si différent de l’annonce)</span>
            <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 10))} className={input} />
          </label>
        ) : null}
        {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink">Annuler</button>
          <button type="button" disabled={!by || pending} onClick={save} className="flex-1 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">{pending ? "Un instant…" : "Confirmer"}</button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">Vous pourrez corriger dans <Link href="/mon-espace/realisations" className="underline">Vendus et loués</Link>.</p>
      </div>
    </div>, document.body);
}
