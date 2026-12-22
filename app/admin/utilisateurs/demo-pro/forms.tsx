"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { resetDemo, setDemoActive, type DemoProfile, type DemoState } from "./actions";

function Submit({ label, busy, plain }: { label: string; busy: string; plain?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={"rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50 " + (plain ? "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50" : "bg-brand-700 text-white hover:bg-brand-800")}>
      {pending ? busy : label}
    </button>
  );
}
const Note = ({ s }: { s: DemoState }) => (s ? <p role="status" className={"text-sm font-semibold " + (s.ok ? "text-emerald-700" : "text-red-700")}>{s.message}</p> : null);

function Password({ required }: { required: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block text-sm font-medium text-ink">
      {required ? "Choisissez un mot de passe" : "Nouveau mot de passe (facultatif)"}
      <span className="mt-1 flex max-w-sm gap-2">
        <input name="password" type={show ? "text" : "password"} required={required} minLength={8} autoComplete="new-password" placeholder="8 caractères au moins" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <button type="button" onClick={() => setShow(!show)} className="shrink-0 text-xs font-semibold text-brand-800 hover:underline">{show ? "Masquer" : "Voir"}</button>
      </span>
    </label>
  );
}

export function CreateForm({ profile }: { profile: DemoProfile }) {
  const [state, action] = useFormState(resetDemo, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="mode" value="create" />
      <input type="hidden" name="profile" value={profile} />
      <Password required />
      <Submit label={profile === "agence" ? "Créer les 3 comptes démo" : "Créer le compte démo"} busy="Création…" />
      <Note s={state} />
    </form>
  );
}

export function RefreshForm({ profile }: { profile: DemoProfile }) {
  const [state, action] = useFormState(resetDemo, null);
  const [change, setChange] = useState(false);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="profile" value={profile} />
      {change ? <Password required={false} /> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Submit label="Remettre à neuf" busy="Remise à neuf…" />
        {change ? null : <button type="button" onClick={() => setChange(true)} className="text-sm font-semibold text-brand-800 hover:underline">Changer aussi le mot de passe</button>}
      </div>
      <Note s={state} />
    </form>
  );
}

export function ActiveForm({ active, profile }: { active: boolean; profile: DemoProfile }) {
  const [state, action] = useFormState(setDemoActive, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="profile" value={profile} />
      <input type="hidden" name="active" value={active ? "0" : "1"} />
      <Submit plain label={active ? "Couper la connexion" : "Rétablir la connexion"} busy="Un instant…" />
      <Note s={state} />
    </form>
  );
}
