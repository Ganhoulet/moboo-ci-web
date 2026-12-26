"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { notCopyAction, setListingStatusAction } from "@/app/mon-espace/actions";

/** Annonce en double du même annonceur : la retirer, ou dire que c'est un autre bien. */
export function CopyNotice({ id, mainId }: { id: string; mainId: string }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    setError("");
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Action impossible.");
  });
  return (
    <div data-action="listing.status" className="mt-1 rounded-lg bg-sky-50 px-2.5 py-2 text-xs text-sky-900">
      <p>Vous avez déjà publié ce bien : c’est <Link href={`/mon-espace/annonces/${mainId}`} className="font-semibold underline">cette annonce</Link> qui apparaît dans les recherches.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => run(() => setListingStatusAction(id, "DISABLED"))}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-ink hover:bg-slate-50 disabled:opacity-50">Retirer cette copie</button>
        <button type="button" disabled={pending} onClick={() => run(() => notCopyAction(id))}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-ink hover:bg-slate-50 disabled:opacity-50">C’est un autre bien</button>
      </div>
      {error ? <p role="alert" className="mt-2 font-semibold text-red-700">{error}</p> : null}
    </div>
  );
}
