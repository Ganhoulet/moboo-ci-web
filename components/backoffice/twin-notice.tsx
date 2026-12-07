"use client";

import { useState, useTransition } from "react";
import { syncTwinAction } from "@/app/admin/immobilier/actions";

interface Twin { kind: "event" | "stay"; name: string; path: string; published: boolean; app: string }

/**
 * Bien repris de l'ancien moboo.ci : le public voit sa fiche Moboo Event / Moboo Resi, pas cette
 * annonce. Les modifications enregistrées ici y sont recopiées ; le bouton recopie tout d'un coup.
 */
export function TwinNotice({ id, twin }: { id: string; twin: Twin }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const what = twin.kind === "event" ? "un espace" : "une résidence meublée";
  return (
    <div className="space-y-2 rounded-md bg-sky-50 px-4 py-3 text-sm text-sky-950 ring-1 ring-sky-200">
      <p>
        Ce bien est {what} <b>{twin.app}</b> : sur le site, les visiteurs voient la fiche{" "}
        {twin.published ? <a href={twin.path} target="_blank" rel="noopener" className="font-semibold underline">{twin.name} ↗</a> : <b>{twin.name}</b>}, pas cette annonce.
        Ce que vous modifiez ici (nom, description, photos, vidéo, adresse, équipements) y est recopié à l’enregistrement.
        {twin.published ? "" : ` Cette fiche est masquée pour l’instant : l’hôte la publie depuis ${twin.app}.`}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button" disabled={pending}
          onClick={() => {
            if (!window.confirm(`Recopier toute cette annonce (nom, description, photos, adresse, équipements) sur la fiche ${twin.app} ? Ce que l’hôte a modifié de son côté sera remplacé.`)) return;
            start(async () => { const r = await syncTwinAction(id); setMsg({ ok: r.ok, text: r.ok ? r.info ?? "Fiche mise à jour." : r.error ?? "Recopie impossible." }); });
          }}
          className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 ring-1 ring-sky-300 hover:bg-sky-100 disabled:opacity-60"
        >
          {pending ? "Recopie…" : "Tout recopier sur la fiche publique"}
        </button>
        {msg ? <span className={"text-xs font-semibold " + (msg.ok ? "text-emerald-700" : "text-rose-700")}>{msg.text}</span> : null}
      </div>
    </div>
  );
}
