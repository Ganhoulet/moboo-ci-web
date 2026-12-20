"use client";

import { useState, useTransition } from "react";
import { choosePasswordAction, type AccessDone } from "./actions";

/** Formulaire « Choisir mon mot de passe », puis identifiant et lien de téléchargement. */
export function ChoosePassword({ token, login, resi, download, app }: { token: string; login: string; resi: boolean; download: string; app?: { name: string; url: string } | null }) {
  const [pwd, setPwd] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [done, setDone] = useState<AccessDone | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (done?.ok) {
    return (
      <div className="space-y-4 rounded-xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
        <p className="font-display text-lg font-bold text-emerald-900">Mot de passe enregistré ✓</p>
        <div className="rounded-lg bg-white p-4 text-sm ring-1 ring-emerald-100">
          <p className="text-muted">Votre identifiant</p>
          <p className="mt-0.5 text-lg font-bold text-ink">{app ? login : done.login ?? login}</p>
          <p className="mt-2 text-muted">et le mot de passe que vous venez de choisir.</p>
        </div>
        {app ? (
          <a href={app.url} className="inline-block rounded-md bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Ouvrir {app.name}</a>
        ) : done.resi ?? resi ? (
          <>
            <p className="text-sm text-emerald-900">Connectez-vous à <strong>Moboo Resi</strong> : vos résidences y sont déjà. Vous y recevez les réservations de Moboo.ci, vous les suivez, et à l’arrivée du voyageur vous saisissez son code.</p>
            <a href={done.download ?? download} className="inline-block rounded-md bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Télécharger Moboo Resi</a>
          </>
        ) : (
          <a href="/connexion" className="inline-block rounded-md bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Me connecter à Moboo.ci</a>
        )}
      </div>
    );
  }

  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      if (pwd.length < 8) return setError("8 caractères au moins.");
      if (pwd !== again) return setError("Les deux mots de passe ne sont pas identiques.");
      setError(null);
      start(async () => {
        const r = await choosePasswordAction(token, pwd);
        if (r.ok) setDone(r); else setError(r.error ?? "Mot de passe non enregistré.");
      });
    }}>
      <label className="block text-sm font-semibold text-slate-700">Nouveau mot de passe
        <input type={show ? "text" : "password"} value={pwd} onChange={(e) => setPwd(e.target.value)} minLength={8} required autoComplete="new-password" className="input mt-1" />
      </label>
      <label className="block text-sm font-semibold text-slate-700">Encore une fois
        <input type={show ? "text" : "password"} value={again} onChange={(e) => setAgain(e.target.value)} minLength={8} required autoComplete="new-password" className="input mt-1" />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Afficher</label>
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      <button disabled={pending} className="w-full rounded-md bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{pending ? "Enregistrement…" : "Enregistrer mon mot de passe"}</button>
    </form>
  );
}
