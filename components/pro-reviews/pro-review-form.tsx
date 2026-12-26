"use client";

import { useState, useTransition } from "react";
import { submitProReviewAction } from "@/app/pro-reviews-actions";
import { CATEGORIES, type AvisItem, type CategoryKey, type Project, type Quality } from "@/lib/pro-reviews";

function StarInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-0.5" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${label} : ${n} sur 5`}
          onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} className="p-0.5">
          <svg width="26" height="26" viewBox="0 0 24 24" className={(hover || value) >= n ? "fill-amber-400" : "fill-slate-200"}><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" /></svg>
        </button>
      ))}
    </div>
  );
}

/** Formulaire d'avis (identique à l'application) : 4 critères, recommandation, qualités, commentaire. */
export function ProReviewForm({ refId, path, qualities, projects = [], initial, certified, token, deal = null }: { refId: string; path: string; qualities: Quality[]; projects?: Project[]; initial: AvisItem | null; certified: boolean; token?: string; deal?: { titre: string; lieu: string; type: string } | null }) {
  const labelToKey = new Map(qualities.map((q) => [q.libelle, q.cle]));
  const [scores, setScores] = useState<Record<CategoryKey, number>>({
    fiabilite: initial?.categories.fiabilite ?? 0, reactivite: initial?.categories.reactivite ?? 0,
    secteur: initial?.categories.secteur ?? 0, accompagnement: initial?.categories.accompagnement ?? 0,
  });
  const [recommend, setRecommend] = useState<boolean | null>(initial?.recommande ?? null);
  const [picked, setPicked] = useState<string[]>((initial?.qualites ?? []).map((l) => labelToKey.get(l) ?? l));
  // Projet déjà choisi : retrouvé au début du titre enregistré (« J’ai loué … »).
  const [project, setProject] = useState(projects.find((p) => initial?.titre?.startsWith(p.libelle))?.cle ?? "");
  const [comment, setComment] = useState(initial?.commentaire ?? "");
  const [dealOk, setDealOk] = useState<boolean | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (done) return <p className="rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{done}</p>;
  return (
    <form className="space-y-5 rounded-2xl border border-slate-200 p-4 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (deal && dealOk === null) { setErr("Dites-nous si cette affaire a bien été faite avec ce professionnel."); return; }
        if (CATEGORIES.some((c) => !scores[c.key])) { setErr("Notez les 4 critères."); return; }
        if (recommend === null) { setErr("Dites-nous si vous recommandez ce professionnel."); return; }
        start(async () => {
          setErr(null);
          const r = await submitProReviewAction(refId, { ...scores, recommande: recommend ? 1 : 0, qualites: picked, commentaire: comment, ...(project ? { projet: project } : {}), ...(token ? { token } : {}), ...(deal ? { affaire: dealOk } : {}) }, path);
          if (r.ok) setDone(r.message ?? "Merci pour votre avis !");
          else setErr(r.error ?? "Envoi impossible.");
        });
      }}>
      <div>
        <p className="font-display text-lg font-bold text-ink">{initial ? "Modifier mon avis" : "Noter ce professionnel"}</p>
        {certified ? <p className="mt-1 text-sm text-emerald-700">✓ Vous l’avez contacté via Moboo : votre avis sera marqué « certifié ».</p> : null}
        {!certified && !token ? <p className="mt-1 text-sm text-slate-600">Votre avis sera relu par l’équipe Moboo avant d’être publié.</p> : null}
        {token ? <p className="mt-1 text-sm text-slate-600">Pas besoin de compte : ce lien est personnel et sert une seule fois.</p> : null}
      </div>
      {deal ? (
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-ink">Avez-vous {deal.type === "sale" ? "acheté" : "loué"} ce bien avec ce professionnel ?</p>
          <p className="mt-0.5 text-sm text-slate-600">{deal.titre}{deal.lieu ? ` · ${deal.lieu}` : ""}</p>
          <div className="mt-2 flex gap-2">
            {[{ v: true, l: "Oui" }, { v: false, l: "Non" }].map((o) => (
              <button key={String(o.v)} type="button" onClick={() => setDealOk(o.v)} aria-pressed={dealOk === o.v}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${dealOk === o.v ? "border-brand-800 bg-brand-800 text-white" : "border-slate-300 text-slate-700 hover:border-brand-700"}`}>{o.l}</button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Si vous répondez oui, son profil indiquera « Confirmée par le client » à côté de ce bien.</p>
        </div>
      ) : null}
      {projects.length ? (
        <div>
          <p className="text-sm font-semibold text-ink">Qu’avez-vous fait avec ce professionnel ? <span className="font-normal text-muted">(facultatif)</span></p>
          <p className="text-xs text-muted">Affiché en titre de votre avis, avec le type de bien et le quartier.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {projects.map((p) => (
              <button key={p.cle} type="button" aria-pressed={project === p.cle} onClick={() => setProject(project === p.cle ? "" : p.cle)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium ${project === p.cle ? "border-brand-800 bg-brand-800 text-white" : "border-slate-300 text-slate-700 hover:border-brand-700"}`}>{p.libelle}</button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map((c) => (
          <div key={c.key}>
            <p className="text-sm font-semibold text-ink">{c.label}</p>
            <p className="text-xs text-muted">{c.help}</p>
            <StarInput label={c.label} value={scores[c.key]} onChange={(n) => setScores((s) => ({ ...s, [c.key]: n }))} />
          </div>
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">Recommandez-vous ce professionnel ?</p>
        <div className="mt-2 flex gap-2">
          {[{ v: true, l: "Oui" }, { v: false, l: "Non" }].map((o) => (
            <button key={String(o.v)} type="button" onClick={() => setRecommend(o.v)} aria-pressed={recommend === o.v}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${recommend === o.v ? "border-brand-800 bg-brand-800 text-white" : "border-slate-300 text-slate-700 hover:border-brand-700"}`}>{o.l}</button>
          ))}
        </div>
      </div>
      {qualities.length ? (
        <div>
          <p className="text-sm font-semibold text-ink">Ses qualités <span className="font-normal text-muted">(facultatif)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {qualities.map((q) => {
              const on = picked.includes(q.cle);
              return (
                <button key={q.cle} type="button" aria-pressed={on} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== q.cle) : [...p, q.cle]))}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-amber-400 bg-amber-50 text-amber-900" : "border-slate-200 text-slate-600 hover:border-amber-300"}`}>{on ? "✓ " : ""}{q.libelle}</button>
              );
            })}
          </div>
        </div>
      ) : null}
      <label className="block">
        <span className="text-sm font-semibold text-ink">Votre expérience <span className="font-normal text-muted">(facultatif)</span></span>
        <textarea className="input mt-1" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} placeholder="Visite, négociation, suivi du dossier…" />
      </label>
      {err ? <p className="text-sm font-medium text-red-600">{err}</p> : null}
      <button disabled={pending} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50">{pending ? "Envoi…" : initial ? "Mettre à jour mon avis" : "Publier mon avis"}</button>
    </form>
  );
}
