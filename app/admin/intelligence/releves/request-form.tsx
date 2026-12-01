"use client";

import { useState } from "react";
import { demanderReleveAction, setPeriodeAction } from "./actions";

/** Fréquence du rappel (3, 6 ou 12 mois). */
export function PeriodePicker({ value }: { value: number }) {
  const [v, setV] = useState(value);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium">Rappel tous les</span>
      {[3, 6, 12].map((m) => (
        <button key={m} type="button" onClick={async () => { setV(m); const r = await setPeriodeAction(m); setMsg(r.ok ? "Enregistré." : r.error ?? "Erreur"); }}
          className={"rounded-full px-3 py-1 font-semibold ring-1 " + (v === m ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink ring-slate-300 hover:bg-slate-50")}>
          {m} mois
        </button>
      ))}
      {msg ? <span className="text-xs text-muted">{msg}</span> : null}
    </div>
  );
}

/** Demande d'un nouveau relevé : zones à couvrir, précisions, puis texte prêt à transmettre. */
export function RequestForm({ zones }: { zones: string[] }) {
  const [sel, setSel] = useState<string[]>(zones);
  const [note, setNote] = useState("");
  const [texte, setTexte] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copie, setCopie] = useState(false);
  const toggle = (z: string) => setSel((s) => (s.includes(z) ? s.filter((x) => x !== z) : [...s, z]));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {zones.map((z) => (
          <button key={z} type="button" onClick={() => toggle(z)}
            className={"rounded-full px-2.5 py-1 text-xs font-semibold ring-1 " + (sel.includes(z) ? "bg-brand-50 text-brand-800 ring-brand-200" : "bg-white text-slate-500 ring-slate-200")}>
            {sel.includes(z) ? "✓ " : ""}{z}
          </button>
        ))}
      </div>
      <div className="flex gap-3 text-xs">
        <button type="button" className="font-semibold text-brand-800 hover:underline" onClick={() => setSel(zones)}>Tout cocher</button>
        <button type="button" className="font-semibold text-brand-800 hover:underline" onClick={() => setSel([])}>Tout décocher</button>
      </div>
      <label className="block text-sm font-medium">Précisions (facultatif)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Ex. : priorité aux terrains de Bingerville et aux bureaux du Plateau" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <button type="button" disabled={busy || sel.length === 0} onClick={async () => {
        setBusy(true); setErr(null); setCopie(false);
        const r = await demanderReleveAction(sel, note);
        setBusy(false);
        if (r.ok) setTexte(r.texte ?? ""); else setErr(r.error ?? "Erreur");
      }} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50">
        {busy ? "Enregistrement…" : "Demander un nouveau relevé"}
      </button>
      {err ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p> : null}
      {texte ? (
        <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="font-semibold">Demande enregistrée. Transmettez ce texte à la personne qui fait le relevé (ou à Claude) :</p>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-white p-3 text-xs text-ink ring-1 ring-emerald-200">{texte}</pre>
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(texte); setCopie(true); } catch { setCopie(false); } }}
            className="mt-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-emerald-300 hover:bg-emerald-100">{copie ? "Copié ✓" : "Copier le texte"}</button>
        </div>
      ) : null}
    </div>
  );
}
