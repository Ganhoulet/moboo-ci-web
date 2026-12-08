"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { myStayReviewAction, stayInviteAction, submitStayReviewAction } from "@/app/reviews-actions";
import { REVIEW_CONTEXTS, REVIEW_CRITERIA, ratingWord, type StayReviewType } from "@/lib/stay-reviews";

const STAR = "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z";

/** Cinq étoiles à toucher (grande cible au doigt) ; retoucher la même étoile efface la note quand c'est permis. */
function StarInput({ value, onChange, label, size = 30, clearable = false }: { value: number; onChange: (n: number) => void; label: string; size?: number; clearable?: boolean }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex shrink-0" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)} onClick={() => onChange(clearable && value === n ? 0 : n)} className="p-1">
          <svg width={size} height={size} viewBox="0 0 24 24" className={(hover || value) >= n ? "fill-amber-400" : "fill-slate-200"} aria-hidden="true"><path d={STAR} /></svg>
        </button>
      ))}
    </div>
  );
}

/**
 * « Donner mon avis » sur un meublé ou un espace : état du compte chargé par le navigateur
 * (la fiche est en cache), puis formulaire à critères.
 */
type Invite = { token: string; valid: boolean; reviewed: boolean; expired: boolean; status: string | null; firstName: string };

const THANKS_PENDING = "Merci ! Votre avis sera publié après validation par notre équipe.";
const THANKS_LIVE = "Merci, votre avis est publié !";

export function StayReviewBox({ type, id, path, moderation }: { type: StayReviewType; id: string; path: string; moderation: boolean }) {
  const [state, setState] = useState<{ logged: boolean; status: string | null } | null>(null);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    // Lien reçu après le séjour : …?avis=1 ouvre le formulaire, &t=<jeton> dispense de se connecter.
    const q = new URLSearchParams(window.location.search);
    const wanted = q.get("avis") === "1";
    const token = (q.get("t") || "").trim();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stop = () => { timers.forEach(clearTimeout); timers.length = 0; };
    if (wanted) {
      setOpen(true);
      // Descendre jusqu'aux avis, et y revenir tant que la page bouge (photos, formulaire qui s'ouvre) ;
      // on arrête dès que la personne touche l'écran.
      // Les derniers essais se font sans animation : un onglet ouvert en arrière-plan n'anime pas.
      const go = (smooth: boolean) => {
        // Droit au formulaire (sous les avis déjà publiés), sinon au titre de la rubrique.
        const el = document.getElementById("donner-mon-avis") ?? document.getElementById("avis");
        if (!el) return;
        const top = el.getBoundingClientRect().top;
        if (top < 40 || top > 160) el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      };
      [0, 500, 1200, 2200, 3500].forEach((ms) => timers.push(setTimeout(() => go(ms < 1200), ms)));
      ["touchstart", "wheel", "keydown", "mousedown"].forEach((ev) => window.addEventListener(ev, stop, { once: true, passive: true }));
    }
    (async () => {
      const [mine, inv] = await Promise.all([
        myStayReviewAction(type, id).catch(() => ({ logged: false, status: null })),
        token ? stayInviteAction(token).catch(() => null) : Promise.resolve(null),
      ]);
      if (!alive) return;
      // Jeton d'un autre lieu : ignoré (le lien doit correspondre à cette fiche).
      if (inv && (!inv.targetId || inv.targetId === id) && (!inv.type || inv.type === type)) setInvite({ token, ...inv });
      setState(mine);
    })();
    return () => { alive = false; stop(); };
  }, [type, id]);

  const thanks = (status?: string | null) => (status === "pending" || (status == null && moderation) ? THANKS_PENDING : THANKS_LIVE);

  if (done) return <p className="rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800" role="status">{done}</p>;
  if (!state) return <div className="h-11 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />;
  const given = state.status ?? (invite?.reviewed ? invite.status ?? "approved" : null);
  if (given) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-ink">
        {given === "pending" ? THANKS_PENDING : given === "rejected" ? "Votre avis n’a pas été retenu." : THANKS_LIVE}
      </p>
    );
  }
  if (invite?.valid) {
    return <StayReviewForm type={type} id={id} path={path} token={invite.token} firstName={invite.firstName} onDone={(status) => setDone(thanks(status))} />;
  }
  if (!state.logged) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-ink">
        {invite?.expired ? "Ce lien d’avis a expiré. " : ""}
        {type === "residence" ? "Vous avez séjourné ici ?" : "Vous avez loué cet espace ?"}{" "}
        <Link href={`/compte?next=${encodeURIComponent(`${path}?avis=1`)}`} className="font-semibold text-brand-800 underline">Connectez-vous pour donner votre avis</Link>.
      </p>
    );
  }
  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full bg-brand-800 hover:bg-brand-900 sm:w-auto">Donner mon avis</button>;
  }
  return <StayReviewForm type={type} id={id} path={path} onDone={(status) => setDone(thanks(status))} />;
}

export function StayReviewForm({ type, id, path, onDone, token, firstName }: { type: StayReviewType; id: string; path: string; onDone: (status?: string) => void; token?: string; firstName?: string }) {
  const [rating, setRating] = useState(0);
  const [criteria, setCriteria] = useState<Record<string, number>>({});
  const [context, setContext] = useState("");
  const [liked, setLiked] = useState("");
  const [improve, setImprove] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const stay = type === "residence";

  return (
    <form className="space-y-5 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) { setErr("Choisissez votre note générale."); return; }
        if (liked.trim().length < 10) { setErr("Dites ce que vous avez aimé (au moins 10 caractères)."); return; }
        start(async () => {
          setErr(null);
          const noted = Object.fromEntries(Object.entries(criteria).filter(([, v]) => v > 0));
          const r = await submitStayReviewAction({ type, id, rating, liked: liked.trim(), improve: improve.trim() || undefined, criteria: Object.keys(noted).length ? noted : undefined, context: context || undefined, path, token });
          if (r.ok) onDone(r.status);
          else setErr(r.error ?? "Envoi impossible.");
        });
      }}>
      <div>
        <p className="font-display text-lg font-bold text-ink">{firstName ? `${firstName}, ` : ""}{firstName ? (stay ? "comment s’est passé votre séjour ?" : "comment s’est passé votre événement ?") : (stay ? "Comment s’est passé votre séjour ?" : "Comment s’est passé votre événement ?")}</p>
        <p className="mt-1 text-sm text-muted">Votre avis aide les prochains clients à choisir. Votre prénom et l’initiale de votre nom apparaissent avec l’avis.</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-ink">Note générale <span className="text-red-600">*</span></p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3">
          <StarInput value={rating} onChange={setRating} label="Note générale" size={34} />
          {rating ? <span className="text-sm font-semibold text-ink">{ratingWord(rating)}</span> : null}
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-ink">Dans le détail <span className="font-normal text-muted">(facultatif)</span></legend>
        <div className="mt-2 divide-y divide-slate-100">
          {REVIEW_CRITERIA[type].map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-2 py-1.5">
              <span className="min-w-0 flex-1 text-sm text-ink">{c.label}</span>
              <StarInput value={criteria[c.key] ?? 0} onChange={(n) => setCriteria((s) => ({ ...s, [c.key]: n }))} label={c.label} size={24} clearable />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-ink">{stay ? "Vous êtes venu(e)…" : "C’était pour…"} <span className="font-normal text-muted">(facultatif)</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {REVIEW_CONTEXTS[type].map((c) => (
            <button key={c} type="button" aria-pressed={context === c} onClick={() => setContext(context === c ? "" : c)}
              className={"rounded-full px-3.5 py-2 text-sm font-medium ring-1 " + (context === c ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-ink ring-slate-300 hover:bg-slate-50")}>
              {c}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="text-sm font-semibold text-ink">Ce que vous avez aimé <span className="text-red-600">*</span></span>
        <textarea className="input mt-1" rows={3} value={liked} onChange={(e) => setLiked(e.target.value)} maxLength={1500}
          placeholder={stay ? "Ex. : logement propre, clim qui marche, gérant disponible…" : "Ex. : salle propre, chaises et bâches en bon état, gérant disponible…"} />
      </label>
      <label className="block">
        <span className="text-sm font-semibold text-ink">Ce qui peut être amélioré <span className="font-normal text-muted">(facultatif)</span></span>
        <textarea className="input mt-1" rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} maxLength={1500}
          placeholder={stay ? "Ex. : coupures d’eau, wifi lent, accès difficile…" : "Ex. : parking trop petit, sono faible, groupe électrogène…"} />
      </label>

      {err ? <p className="text-sm font-medium text-red-600" role="alert">{err}</p> : null}
      <button disabled={pending} className="btn-primary w-full bg-brand-800 hover:bg-brand-900 disabled:opacity-50 sm:w-auto">{pending ? "Envoi…" : "Envoyer mon avis"}</button>
    </form>
  );
}
