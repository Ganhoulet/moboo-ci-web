"use client";

import { useState, useTransition } from "react";
import { notMeAction, notMeCodeAction } from "@/app/confirmer/actions";

/**
 * « Ce n'est pas mon numéro » : la personne dont le numéro est affiché par erreur (faux agent) le prouve
 * avec un code, et tout ce qui est publié avec ce numéro est retiré tout de suite (quarantaine).
 */
export function NotMeButton({ targetType, targetId, small }: { targetType: "listing" | "account" | "agent"; targetId: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"phone" | "code" | "done">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [details, setDetails] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const reset = () => { setStep("phone"); setCode(""); setErr(null); setDevCode(null); };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); reset(); }}
        className={"inline-flex items-center gap-1.5 font-semibold underline-offset-2 hover:text-red-600 hover:underline " + (small ? "text-xs text-slate-400" : "text-sm text-slate-500")}>
        C’est mon numéro, mais ce n’est pas moi
      </button>
      {open ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Ce n’est pas moi" onClick={() => setOpen(false)}>
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-ink shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <p className="font-display text-lg font-bold">Votre numéro est affiché par erreur ?</p>
              <button type="button" aria-label="Fermer" onClick={() => setOpen(false)} className="text-2xl leading-none text-slate-400 hover:text-ink">×</button>
            </div>
            {step === "done" ? (
              <div className="py-4 text-center">
                <p className="text-3xl">🙏</p>
                <p className="mt-2 font-semibold">C’est fait : les annonces et le compte publiés avec votre numéro ne sont plus visibles.</p>
                <p className="mt-1 text-sm text-muted">L’équipe Moboo est prévenue. Toutes nos excuses pour la gêne.</p>
                <button type="button" onClick={() => setOpen(false)} className="btn-primary mt-5 bg-brand-800 hover:bg-brand-900">Fermer</button>
              </div>
            ) : step === "phone" ? (
              <form className="mt-3 space-y-3" onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  setErr(null);
                  const r = await notMeCodeAction({ targetType, targetId, phone });
                  if (!r.ok) { setErr(r.error ?? "Envoi du code impossible."); return; }
                  setDevCode(r.devCode ?? null);
                  setStep("code");
                });
              }}>
                <p className="text-sm text-muted">Saisissez le numéro affiché sur cette page. Vous allez recevoir un code pour prouver qu’il est à vous : tout ce qui est publié avec ce numéro sera alors retiré.</p>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" required className="input" placeholder="07 00 00 00 00" />
                <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={2} maxLength={300} className="input text-sm" placeholder="Précisez si vous voulez (ex. je ne suis pas agent, je reçois des appels)" />
                <button disabled={pending} className="w-full rounded-lg bg-ink px-4 py-2.5 font-semibold text-white disabled:opacity-50">{pending ? "Envoi…" : "Recevoir le code"}</button>
              </form>
            ) : (
              <form className="mt-3 space-y-3" onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  setErr(null);
                  const r = await notMeAction({ targetType, targetId, phone, code: code.replace(/\s/g, ""), details: details || undefined });
                  if (!r.ok) { setErr(r.error ?? "Code non accepté."); return; }
                  setStep("done");
                });
              }}>
                <p className="text-sm text-muted">Saisissez le code reçu au {phone}.</p>
                <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} className="input text-center font-display text-2xl tracking-[0.3em]" placeholder="123 456" />
                {devCode ? <p className="text-xs text-amber-700">Code d’essai (hors production) : {devCode}</p> : null}
                <button disabled={pending || code.replace(/\s/g, "").length < 6} className="w-full rounded-lg bg-ink px-4 py-2.5 font-semibold text-white disabled:opacity-50">{pending ? "Vérification…" : "Retirer ces annonces"}</button>
                <button type="button" onClick={reset} className="w-full text-sm font-semibold text-slate-500 hover:underline">Changer de numéro</button>
              </form>
            )}
            {err ? <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{err}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
