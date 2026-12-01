"use client";

import { useState, useTransition } from "react";
import { AD_SECTORS } from "@/lib/accounts";
import { requestCallbackAction } from "@/app/annoncer-sur-moboo/actions";

const BUDGETS = ["Moins de 100 000 F / mois", "100 000 à 300 000 F / mois", "300 000 à 1 000 000 F / mois", "Plus de 1 000 000 F / mois", "Je ne sais pas encore"];

/** Formulaire « Être rappelé » (banques, assurances, gros annonceurs) : un account manager rappelle. */
export function AdCallbackForm({ slots }: { slots: { id: string; label: string }[] }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ company: "", name: "", phone: "", email: "", sector: "", budget: "", slots: [] as string[], message: "", website: "" });
  if (done) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-6 text-emerald-900 ring-1 ring-emerald-200">
        <p className="font-display text-lg font-bold">Merci, votre demande est bien arrivée.</p>
        <p className="mt-1 text-sm">Un membre de l’équipe Moboo vous rappelle très vite pour vous proposer une offre adaptée.</p>
      </div>
    );
  }
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      start(async () => { setErr(null); const r = await requestCallbackAction(f); if (r.ok) setDone(true); else setErr(r.error ?? "Envoi impossible."); });
    }}>
      <label className="block text-sm font-semibold">Entreprise<input className="input mt-1" required maxLength={120} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} placeholder="Ex. Meubles Ivoire" /></label>
      <label className="block text-sm font-semibold">Votre nom<input className="input mt-1" required maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Téléphone (WhatsApp de préférence)<input className="input mt-1" required type="tel" maxLength={24} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="07 00 00 00 00" /></label>
      <label className="block text-sm font-semibold">E-mail (facultatif)<input className="input mt-1" type="email" maxLength={160} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Secteur
        <select className="input mt-1" value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value })}>
          <option value="">— Choisir —</option>
          {AD_SECTORS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">Budget envisagé
        <select className="input mt-1" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })}>
          <option value="">— Choisir —</option>
          {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </label>
      {slots.length ? (
        <fieldset className="text-sm sm:col-span-2">
          <legend className="font-semibold">Emplacements qui vous intéressent</legend>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            {slots.map((s) => (
              <label key={s.id} className="flex items-center gap-2"><input type="checkbox" checked={f.slots.includes(s.id)} onChange={(e) => setF({ ...f, slots: e.target.checked ? [...f.slots, s.id] : f.slots.filter((x) => x !== s.id) })} /> {s.label}</label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label className="block text-sm font-semibold sm:col-span-2">Votre projet (facultatif)<textarea className="input mt-1 h-24" maxLength={1000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Ex. campagne de 3 mois pour notre nouvelle offre de prêt immobilier" /></label>
      {/* Champ piège anti-robots (invisible pour les visiteurs). */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      <div className="sm:col-span-2">
        <button disabled={pending} className="rounded-full bg-brand-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-900 disabled:opacity-50">{pending ? "Envoi…" : "Être rappelé"}</button>
        {err ? <p className="mt-2 text-sm text-red-700">{err}</p> : null}
        <p className="mt-2 text-xs text-muted">Vos coordonnées servent seulement à vous rappeler au sujet de votre publicité.</p>
      </div>
    </form>
  );
}
