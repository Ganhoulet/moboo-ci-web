"use client";

import { useState, useTransition } from "react";
import { confirmListingAction } from "@/app/mon-espace/actions";
import { ClosedDialog } from "@/components/closed-dialog";

const closedOf = (t: "rent" | "sale") => ({ word: t === "sale" ? "vendu" : "loué" });

/** Bouton visible sur chaque annonce en ligne, puis « Qui a conclu l'affaire ? ». */
export function MarkClosedButton({ id, title, transaction }: { id: string; title: string; transaction: "rent" | "sale" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button data-action="deals.manage" type="button" onClick={() => setOpen(true)}
        className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50">Marquer {closedOf(transaction).word}</button>
      {open ? <ClosedDialog target={{ id, title, transaction }} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export interface AskItem { id: string; title: string; transaction: "rent" | "sale"; photo: string | null; place: string }

/** « Toujours disponible ? » : annonces en ligne depuis longtemps, trois à la fois. */
export function StillAvailable({ items }: { items: AskItem[] }) {
  const [done, setDone] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [closing, setClosing] = useState<AskItem | null>(null);
  const [pending, start] = useTransition();
  const left = items.filter((l) => !done.includes(l.id));
  if (!left.length && !msg) return null;

  const keep = (l: AskItem) => start(async () => {
    setError("");
    const r = await confirmListingAction(l.id);
    if (!r.ok) { setError(r.error ?? "Action impossible."); return; }
    setDone((d) => [...d, l.id]);
    setMsg(`Merci ! « ${l.title} » reste en ligne.`);
  });

  return (
    <section className="mb-4 rounded-2xl bg-white p-4 shadow-card sm:p-5" data-action="listing.status">
      {left.length ? (
        <>
          <h2 className="font-display text-lg font-bold text-ink">Toujours disponible{left.length > 1 ? "s" : ""} ?</h2>
          <p className="mt-1 text-sm text-muted">Les affaires que vous concluez s’ajoutent à votre profil : c’est ce qui rassure les prochains clients.</p>
        </>
      ) : null}
      {msg ? <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{msg}</p> : null}
      {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
      <div className="mt-2 divide-y divide-slate-100">
        {left.slice(0, 3).map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-3 py-3">
            {l.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.photo} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
            ) : <span className="h-12 w-16 shrink-0 rounded-lg bg-slate-100" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{l.title}</p>
              <p className="truncate text-xs text-muted">{l.place}</p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <button type="button" disabled={pending} onClick={() => keep(l)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-50 sm:flex-none">Toujours disponible</button>
              <button type="button" disabled={pending} onClick={() => setClosing(l)}
                className="flex-1 rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:flex-none">Déjà {closedOf(l.transaction).word}</button>
            </div>
          </div>
        ))}
      </div>
      {left.length > 3 ? <p className="text-xs text-muted">Encore {left.length - 3} à vérifier ensuite.</p> : null}
      {closing ? <ClosedDialog target={closing} onClose={() => setClosing(null)} onDone={(m) => { setDone((d) => [...d, closing.id]); setMsg(m); }} /> : null}
    </section>
  );
}
