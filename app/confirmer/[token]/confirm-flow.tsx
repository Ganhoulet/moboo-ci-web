"use client";

import { useState, useTransition } from "react";
import { confirmAnswerAction, confirmCodeAction } from "../actions";
import type { OcItem } from "@/lib/owner-confirm";

type Step = "choose" | "code" | "partial" | "no" | "done";
const CH: Record<string, string> = { whatsapp: "sur WhatsApp", sms: "par SMS", email: "par e-mail" };

/** Page du lien personnel : « Oui, c'est moi » (code), « Non », « Une partie seulement ». */
export function ConfirmFlow({ token, phone, items, test }: { token: string; phone: string; items: OcItem[]; test: boolean }) {
  const [step, setStep] = useState<Step>("choose");
  const [answer, setAnswer] = useState<"yes" | "partial" | "no">("yes");
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [code, setCode] = useState("");
  const [sentBy, setSentBy] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const askCode = (a: "yes" | "partial") => start(async () => {
    setErr(null);
    setAnswer(a);
    const r = await confirmCodeAction(token);
    if (!r.ok) { setErr(r.error ?? "Envoi du code impossible."); return; }
    setSentBy(r.channel ?? null);
    setDevCode(r.devCode ?? null);
    setStep("code");
  });
  const submit = (a: "yes" | "partial" | "no") => start(async () => {
    setErr(null);
    const r = await confirmAnswerAction(token, a, a === "no" ? undefined : code.replace(/\s/g, ""), a === "partial" ? [...keep] : undefined);
    if (!r.ok) { setErr(r.error ?? "Réponse non enregistrée."); return; }
    setAnswer(a);
    setStep("done");
  });

  if (step === "done") {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-4xl">{answer === "no" ? "🙏" : "✅"}</p>
        <p className="mt-2 font-display text-xl font-bold text-ink">Merci, votre réponse est enregistrée</p>
        <p className="mt-2 text-sm text-muted">
          {answer === "yes" ? "Vos annonces sont confirmées. Elles restent en ligne sur moboo.ci."
            : answer === "partial" ? "Les biens que vous avez cochés restent en ligne. Les autres ne sont plus visibles."
            : "Les annonces et le compte liés à votre numéro ne sont plus visibles sur moboo.ci. Toutes nos excuses pour la gêne."}
        </p>
        {test ? <p className="mt-3 rounded-md bg-amber-50 p-2 text-xs text-amber-800">Essai : rien n’a été modifié sur le site.</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {step === "choose" ? (
        <div className="grid gap-2">
          <button type="button" disabled={pending} onClick={() => askCode("yes")} className="rounded-xl bg-emerald-600 px-4 py-3.5 text-left font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            Oui, c’est moi
            <span className="block text-xs font-normal text-emerald-50">Ces annonces sont bien les miennes. Je reçois un code pour le prouver.</span>
          </button>
          <button type="button" disabled={pending} onClick={() => setStep("no")} className="rounded-xl bg-white px-4 py-3.5 text-left font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">
            Non, ce n’est pas moi / je ne suis pas agent
            <span className="block text-xs font-normal text-muted">Ces annonces et ce compte ne seront plus visibles.</span>
          </button>
          {items.length > 1 ? (
            <button type="button" disabled={pending} onClick={() => setStep("partial")} className="rounded-xl bg-white px-4 py-3.5 text-left font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">
              Une partie seulement
              <span className="block text-xs font-normal text-muted">Je coche les biens qui sont à moi.</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {step === "partial" ? (
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold text-ink">Cochez les biens qui sont à vous</p>
          <div className="space-y-2">
            {items.map((i) => (
              <label key={i.ref} className={"flex cursor-pointer items-center gap-3 rounded-lg border p-2 " + (keep.has(i.ref) ? "border-emerald-500 bg-emerald-50" : "border-slate-200")}>
                <input type="checkbox" checked={keep.has(i.ref)} onChange={() => setKeep((s) => { const n = new Set(s); if (n.has(i.ref)) n.delete(i.ref); else n.add(i.ref); return n; })} />
                <span className="truncate text-sm">{i.title}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={pending || !keep.size} onClick={() => askCode("partial")} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white disabled:opacity-40">Continuer</button>
            <button type="button" onClick={() => setStep("choose")} className="rounded-lg bg-white px-4 py-2 font-semibold ring-1 ring-slate-300">Retour</button>
          </div>
        </div>
      ) : null}

      {step === "no" ? (
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold text-ink">Vous confirmez que ces annonces ne sont pas les vôtres ?</p>
          <p className="text-sm text-muted">Elles seront retirées du site tout de suite, avec le compte lié à votre numéro. Vous recevrez une confirmation.</p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => submit("no")} className="rounded-lg bg-ink px-4 py-2 font-semibold text-white disabled:opacity-50">{pending ? "Envoi…" : "Oui, ce n’est pas moi"}</button>
            <button type="button" onClick={() => setStep("choose")} className="rounded-lg bg-white px-4 py-2 font-semibold ring-1 ring-slate-300">Retour</button>
          </div>
        </div>
      ) : null}

      {step === "code" ? (
        <form onSubmit={(e) => { e.preventDefault(); submit(answer === "partial" ? "partial" : "yes"); }} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold text-ink">Saisissez le code reçu {sentBy ? CH[sentBy] ?? "" : ""} au {phone}</p>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123 456" className="input text-center font-display text-2xl tracking-[0.3em]" />
          {devCode ? <p className="text-xs text-amber-700">Code d’essai (hors production) : {devCode}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button disabled={pending || code.replace(/\s/g, "").length < 6} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white disabled:opacity-40">{pending ? "Vérification…" : "Valider"}</button>
            <button type="button" disabled={pending} onClick={() => askCode(answer === "partial" ? "partial" : "yes")} className="rounded-lg bg-white px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Renvoyer le code</button>
          </div>
        </form>
      ) : null}

      {err ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{err}</p> : null}
    </div>
  );
}
