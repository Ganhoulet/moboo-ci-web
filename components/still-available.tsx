"use client";

import { useState, useTransition } from "react";
import { confirmListingAction, setListingStatusAction } from "@/app/mon-espace/actions";

const closedOf = (t: "rent" | "sale") => (t === "sale" ? { status: "SOLD", word: "vendu" } : { status: "RENTED", word: "loué" });

/** Bouton visible sur chaque annonce en ligne : « Loué ? » / « Vendu ? ». */
export function MarkClosedButton({ id, transaction }: { id: string; transaction: "rent" | "sale" }) {
  const [pending, start] = useTransition();
  const c = closedOf(transaction);
  return (
    <button data-action="listing.status" type="button" disabled={pending}
      onClick={() => {
        if (!window.confirm(`Ce bien est ${c.word} ? Il ne sera plus proposé aux clients et s’ajoutera aux biens vendus et loués de votre profil.`)) return;
        start(async () => { const r = await setListingStatusAction(id, c.status); if (!r.ok) window.alert(r.error); });
      }}
      className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50 disabled:opacity-50">
      {pending ? "Un instant…" : `Marquer ${c.word}`}
    </button>
  );
}

export interface AskItem { id: string; title: string; transaction: "rent" | "sale"; photo: string | null; place: string }

/** « Toujours disponible ? » : annonces en ligne depuis longtemps, trois à la fois. */
export function StillAvailable({ items }: { items: AskItem[] }) {
  const [done, setDone] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const left = items.filter((l) => !done.includes(l.id));
  if (!left.length && !msg) return null;

  const answer = (l: AskItem, closed: boolean) => start(async () => {
    setError("");
    const c = closedOf(l.transaction);
    const r = closed ? await setListingStatusAction(l.id, c.status) : await confirmListingAction(l.id);
    if (!r.ok) { setError(r.error ?? "Action impossible."); return; }
    setDone((d) => [...d, l.id]);
    setMsg(closed ? `Bravo ! « ${l.title} » est marqué ${c.word} et s’ajoute à votre profil.` : `Merci ! « ${l.title} » reste en ligne.`);
  });

  return (
    <section className="mb-4 rounded-2xl bg-white p-4 shadow-card sm:p-5" data-action="listing.status">
      {left.length ? (
        <>
          <h2 className="font-display text-lg font-bold text-ink">Toujours disponible{left.length > 1 ? "s" : ""} ?</h2>
          <p className="mt-1 text-sm text-muted">Chaque bien loué ou vendu s’ajoute à votre profil : c’est ce qui rassure les prochains clients.</p>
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
              <button type="button" disabled={pending} onClick={() => answer(l, false)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-50 sm:flex-none">Toujours disponible</button>
              <button type="button" disabled={pending} onClick={() => answer(l, true)}
                className="flex-1 rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:flex-none">Déjà {closedOf(l.transaction).word}</button>
            </div>
          </div>
        ))}
      </div>
      {left.length > 3 ? <p className="text-xs text-muted">Encore {left.length - 3} à vérifier ensuite.</p> : null}
    </section>
  );
}
