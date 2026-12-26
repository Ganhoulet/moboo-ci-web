"use client";

import { useState } from "react";
import { essaiAction, importAction, rafraichirAction, reglagesAction, type ImportResult } from "./actions";
import { SEG } from "./libelles";

const pill = (on: boolean) => "rounded-full px-3 py-1 font-semibold ring-1 " + (on ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink ring-slate-300 hover:bg-slate-50");

function useAction() {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, okText = "Enregistré.") => {
    setBusy(true); setMsg(null);
    const r = await fn();
    setBusy(false);
    setMsg(r.ok ? { ok: true, t: r.message ?? okText } : { ok: false, t: r.error ?? "Erreur" });
    return r.ok;
  };
  const Msg = () => (msg ? <span className={"text-xs " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.t}</span> : null);
  return { run, busy, Msg };
}

/** Interrupteur (général, source, fusion). */
export function Interrupteur({ on, label, sous, champ, sourceId }: { on: boolean; label: string; sous?: string; champ: "actif" | "fusion" | "source"; sourceId?: string }) {
  const [v, setV] = useState(on);
  const { run, busy, Msg } = useAction();
  const basculer = async () => {
    const n = !v;
    const ok = await run(() => reglagesAction(champ === "source" ? { sources: { [sourceId!]: n } } : { [champ]: n }), n ? "Allumé." : "Éteint.");
    if (ok) setV(n);
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" role="switch" aria-checked={v} disabled={busy} onClick={basculer}
        className={"relative h-6 w-11 shrink-0 rounded-full transition " + (v ? "bg-brand-700" : "bg-slate-300") + (busy ? " opacity-60" : "")}>
        <span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition " + (v ? "left-[22px]" : "left-0.5")} />
      </button>
      <div className="min-w-0"><p className="text-sm font-semibold text-ink">{label}</p>{sous ? <p className="text-xs text-muted">{sous}</p> : null}</div>
      <Msg />
    </div>
  );
}

/** Fréquence en mois (1, 2, 3 ou autre) ou date précise. */
export function Frequence({ mois, dateFixe }: { mois: number; dateFixe: string | null }) {
  const [m, setM] = useState(mois);
  const [autre, setAutre] = useState(![1, 2, 3].includes(mois));
  const [date, setDate] = useState(dateFixe ?? "");
  const { run, busy, Msg } = useAction();
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">Tous les</span>
        {[1, 2, 3].map((x) => (
          <button key={x} type="button" disabled={busy} className={pill(!autre && m === x)} onClick={async () => { setAutre(false); setM(x); await run(() => reglagesAction({ frequenceMois: x })); }}>{x} mois</button>
        ))}
        <button type="button" className={pill(autre)} onClick={() => setAutre(true)}>Autre</button>
        {autre ? (
          <span className="flex items-center gap-1">
            <input type="number" min={1} max={12} value={m} onChange={(e) => setM(Number(e.target.value))} className="w-16 rounded-md border border-slate-300 px-2 py-1" />
            <span>mois</span>
            <button type="button" disabled={busy} onClick={() => run(() => reglagesAction({ frequenceMois: m }))} className="rounded-md bg-white px-3 py-1 font-semibold ring-1 ring-slate-300 hover:bg-slate-50">OK</button>
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">Ou à une date précise :</span>
        <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1" />
        <button type="button" disabled={busy || !date} onClick={() => run(() => reglagesAction({ dateFixe: date }))} className="rounded-md bg-white px-3 py-1 font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Programmer</button>
        {dateFixe ? <button type="button" disabled={busy} onClick={async () => { setDate(""); await run(() => reglagesAction({ dateFixe: null }), "Date retirée."); }} className="text-xs font-semibold text-red-700 hover:underline">Retirer la date</button> : null}
      </div>
      <Msg />
    </div>
  );
}

export function Rafraichir({ disabled }: { disabled?: boolean }) {
  const { run, busy, Msg } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy || disabled} onClick={() => run(() => rafraichirAction())}
        className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
        {busy ? "Lancement…" : "Rafraîchir maintenant"}
      </button>
      <Msg />
    </div>
  );
}

/** Essai limité : demande confirmation, car le site est vraiment visité. */
export function Essai({ source, nom, pages, disabled }: { source: string; nom: string; pages: number; disabled?: boolean }) {
  const [sur, setSur] = useState(false);
  const { run, busy, Msg } = useAction();
  return (
    <div className="mt-2 flex flex-wrap items-center justify-end gap-2 text-xs">
      {sur ? (
        <>
          <span className="text-ink">Lire {pages} pages de {nom} maintenant ?</span>
          <button type="button" disabled={busy} onClick={async () => { await run(() => essaiAction(source)); setSur(false); }} className="rounded-md bg-brand-700 px-3 py-1 font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{busy ? "Lancement…" : "Lancer l’essai"}</button>
          <button type="button" onClick={() => setSur(false)} className="font-semibold text-muted hover:underline">Annuler</button>
        </>
      ) : (
        <button type="button" disabled={disabled} onClick={() => setSur(true)} className="rounded-md bg-white px-3 py-1 font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Essai limité</button>
      )}
      <Msg />
    </div>
  );
}

const MODELE_STATS = "commune;transaction;type;chambres;mediane;bas;haut;nombre;mois\nCocody;location;Appartement;2;300000;250000;350000;12;2026-11\nYopougon;vente;Terrain;;15000000;12000000;18000000;8;2026-11\n";
const MODELE_ANNONCES = "commune;transaction;type;chambres;prix;mois\nCocody;location;Appartement;2;300000;2026-11\nMarcory;location;Studio;;120000;2026-11\n";
const modele = (csv: string) => `data:text/csv;charset=utf-8,${encodeURIComponent("﻿" + csv)}`;

/** Import manuel d'un relevé : aperçu, puis enregistrement des seules statistiques. */
export function ImportReleve() {
  const mois = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
  const [nom, setNom] = useState(`Relevé terrain — ${mois}`);
  const [csv, setCsv] = useState("");
  const [fichier, setFichier] = useState("");
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const envoyer = async (dryRun: boolean) => {
    setBusy(true); setErr(null);
    const r = await importAction({ nom, csv, dryRun });
    setBusy(false);
    if (r.ok) setRes(r.data); else { setErr(r.error); setRes(null); }
  };
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">Nom du relevé (visible seulement ici)
        <input value={nom} onChange={(e) => setNom(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 sm:max-w-md" />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <input type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setFichier(f.name); setCsv(await f.text()); setRes(null); } }} />
        <a download="modele-statistiques.csv" href={modele(MODELE_STATS)} className="font-semibold text-brand-800 hover:underline">Modèle « statistiques »</a>
        <a download="modele-annonces-relevees.csv" href={modele(MODELE_ANNONCES)} className="font-semibold text-brand-800 hover:underline">Modèle « annonces relevées »</a>
      </div>
      <p className="text-xs text-muted">
        Deux formats, à enregistrer depuis Excel en CSV : <b>statistiques</b> (commune, transaction, type, chambres, médiane, bas, haut, nombre d’annonces, mois) pour des données achetées ou d’un partenaire,
        ou <b>annonces relevées</b> (commune, transaction, type, chambres, prix, mois) pour un relevé terrain. Les annonces sont regroupées tout de suite : seuls les chiffres par commune et par type sont gardés, à partir de 3 annonces.
      </p>
      <div className="flex gap-2">
        <button disabled={busy || !csv || nom.trim().length < 3} onClick={() => envoyer(true)} className="rounded-md bg-white px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Aperçu{fichier ? ` de ${fichier}` : ""}</button>
        <button disabled={busy || !res || res.enregistre || res.points === 0} onClick={() => envoyer(false)} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">Importer {res && !res.enregistre ? `${res.points} chiffre(s)` : ""}</button>
      </div>
      {err ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p> : null}
      {res ? (
        <div className={"rounded-md p-3 text-sm " + (res.enregistre ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700")}>
          <p className="font-semibold">{res.enregistre ? `${res.points} chiffre(s) enregistré(s) (${res.format}).` : `Format « ${res.format} » : ${res.valides} ligne(s) valide(s) → ${res.points} chiffre(s) ; ${res.nbErreurs} ligne(s) à corriger${res.ecartees ? ` ; ${res.ecartees} prix absurde(s) écarté(s)` : ""}.`}</p>
          {res.apercu.length ? (
            <ul className="mt-1 text-xs">{res.apercu.map((a, i) => <li key={i}>{a.commune} · {a.tx === "rent" ? "location" : "vente"} · {SEG[a.seg] ?? a.seg} : {a.median.toLocaleString("fr-FR")} F ({a.count} annonces, {a.periode})</li>)}</ul>
          ) : null}
          {res.erreurs.length ? <ul className="mt-1 list-disc pl-5 text-xs">{res.erreurs.slice(0, 10).map((e) => <li key={e.ligne}>Ligne {e.ligne} : {e.erreurs.join(", ")}</li>)}</ul> : null}
        </div>
      ) : null}
    </div>
  );
}
