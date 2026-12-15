"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createUserAction, type AccountManagerOption, type CreateUserInput, type CreateUserResult } from "@/app/admin/backoffice-actions";
import { accountTypeDef } from "@/lib/accounts";
import { TYPE_LABEL } from "./ui";

const CHANNELS: { key: CreateUserInput["channel"]; label: string }[] = [
  { key: "whatsapp", label: "WhatsApp" }, { key: "sms", label: "SMS" }, { key: "email", label: "E-mail" }, { key: "none", label: "Je l’envoie moi-même" },
];
const PRO = (t: string) => t !== "particulier";

/**
 * Back-office → Utilisateurs → Ajouter (façon WordPress « Ajouter un utilisateur »).
 * Aucun mot de passe : la personne reçoit un lien pour choisir le sien (7 jours).
 */
export function UserCreateForm({ managers, canAssign }: { managers: AccountManagerOption[]; canAssign: boolean }) {
  const [pending, start] = useTransition();
  const [v, setV] = useState({
    firstName: "", lastName: "", phone: "", whatsapp: "", email: "", accountType: "particulier", accountSubtype: "",
    companyName: "", city: "Abidjan", commune: "", serviceAreas: "", channel: "whatsapp" as CreateUserInput["channel"], managerId: "",
  });
  const [res, setRes] = useState<CreateUserResult | null>(null);
  const def = accountTypeDef(v.accountType);
  const needsCompany = v.accountType === "entreprise" || v.accountType === "etablissement";
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  const field = (k: keyof typeof v, label: string, o: { type?: string; placeholder?: string; required?: boolean; hint?: string } = {}) => (
    <label className="block text-sm font-medium text-ink">
      {label}{o.required ? <span className="text-red-600"> *</span> : null}
      <input type={o.type ?? "text"} value={v[k]} onChange={set(k)} placeholder={o.placeholder} required={o.required} className="input mt-1 text-sm font-normal" />
      {o.hint ? <span className="mt-0.5 block text-xs font-normal text-muted">{o.hint}</span> : null}
    </label>
  );

  if (res?.ok && res.id) {
    const sentOk = res.access && Object.values(res.access.sent ?? {}).some(Boolean);
    return (
      <div className="space-y-3 rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-base font-semibold text-emerald-700">✓ Compte créé.</p>
        {res.access ? (
          res.access.channel === "none" || !sentOk ? (
            <div className="space-y-2 text-sm">
              <p className={res.access.channel === "none" ? "text-slate-700" : "text-amber-800"}>
                {res.access.channel === "none" ? "Envoyez ce message à la personne :" : "Le lien n’est pas parti automatiquement. Envoyez ce message vous-même :"}
              </p>
              <textarea readOnly rows={4} value={res.access.message} className="input text-sm" onFocus={(e) => e.currentTarget.select()} />
              <a href={res.access.waLink} target="_blank" rel="noopener" className="inline-block rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">Ouvrir WhatsApp</a>
            </div>
          ) : (
            <p className="text-sm text-slate-700">Le lien pour choisir son mot de passe a été envoyé par {CHANNELS.find((c) => c.key === res.access!.channel)?.label} (valable {res.access.expiresInDays} jours).</p>
          )
        ) : <p className="text-sm text-amber-800">Le lien d’activation n’a pas été préparé{res.accessError ? ` : ${res.accessError}` : ""}. Renvoyez-le depuis la fiche (carte « Mot de passe »).</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link href={`/admin/utilisateurs/${res.id}`} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Ouvrir la fiche</Link>
          <button type="button" onClick={() => { setRes(null); setV({ ...v, firstName: "", lastName: "", phone: "", whatsapp: "", email: "", companyName: "", commune: "", serviceAreas: "" }); }}
            className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">Créer un autre compte</button>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const input: CreateUserInput = { ...v, managerId: v.managerId || undefined, accountSubtype: v.accountSubtype || undefined };
          const r = await createUserAction(input);
          setRes(r);
          if (r.ok) window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }}>
      <fieldset className="space-y-3">
        <legend className="text-xs font-bold uppercase tracking-wide text-muted">Type de compte</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-ink">Type<span className="text-red-600"> *</span>
            <select value={v.accountType} onChange={(e) => setV({ ...v, accountType: e.target.value, accountSubtype: "" })} className="input mt-1 text-sm font-normal">
              {Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          {def.subtypes.length ? (
            <label className="block text-sm font-medium text-ink">Activité
              <select value={v.accountSubtype} onChange={set("accountSubtype")} className="input mt-1 text-sm font-normal">
                <option value="">—</option>
                {def.subtypes.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
              </select>
            </label>
          ) : null}
        </div>
        {v.accountType !== "particulier" ? field("companyName", needsCompany ? "Entreprise / établissement" : "Entreprise (facultatif)", { required: needsCompany }) : null}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-xs font-bold uppercase tracking-wide text-muted">Identité et coordonnées</legend>
        <div className="grid gap-3 sm:grid-cols-2">{field("firstName", "Prénom")}{field("lastName", "Nom")}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("phone", "Téléphone (sert à se connecter)", { type: "tel", required: true, placeholder: "07 00 00 00 00", hint: PRO(v.accountType) ? "Professionnel : numéro de Côte d’Ivoire (+225) obligatoire." : "Numéro étranger accepté avec l’indicatif (+33…)." })}
          {field("whatsapp", "WhatsApp (si différent)", { type: "tel" })}
        </div>
        {field("email", "E-mail (facultatif)", { type: "email" })}
        <div className="grid gap-3 sm:grid-cols-2">{field("city", "Ville")}{field("commune", "Commune")}</div>
        {PRO(v.accountType) ? (
          <label className="block text-sm font-medium text-ink">Communes et zones couvertes
            <textarea value={v.serviceAreas} onChange={set("serviceAreas")} rows={2} placeholder="Cocody, Riviera, Bingerville" className="input mt-1 text-sm font-normal" />
            <span className="mt-0.5 block text-xs font-normal text-muted">Séparées par des virgules (annuaire des agents).</span>
          </label>
        ) : null}
      </fieldset>

      {canAssign && managers.length ? (
        <label className="block text-sm font-medium text-ink">Account manager (portefeuille)
          <select value={v.managerId} onChange={set("managerId")} className="input mt-1 text-sm font-normal">
            <option value="">— Aucun pour l’instant —</option>
            {managers.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.accounts} compte{m.accounts > 1 ? "s" : ""})</option>)}
          </select>
        </label>
      ) : null}

      <fieldset>
        <legend className="text-sm font-medium text-ink">Envoyer le lien d’activation par</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {CHANNELS.map((c) => (
            <label key={c.key} className={"cursor-pointer rounded-md px-3 py-1.5 text-sm ring-1 " + (v.channel === c.key ? "bg-brand-50 font-semibold text-brand-800 ring-brand-700" : "text-slate-700 ring-slate-300")}>
              <input type="radio" name="channel" value={c.key} checked={v.channel === c.key} onChange={() => setV({ ...v, channel: c.key })} className="sr-only" />{c.label}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">Aucun mot de passe n’est créé ni affiché : la personne choisit le sien avec ce lien (valable 7 jours, usage unique).</p>
      </fieldset>

      {res && !res.ok ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
          {res.error}{res.existingId ? <> · <Link href={`/admin/utilisateurs/${res.existingId}`} className="font-semibold underline">Ouvrir la fiche existante</Link></> : null}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button disabled={pending} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{pending ? "Création…" : "Créer le compte"}</button>
        <Link href="/admin/utilisateurs" className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Annuler</Link>
      </div>
    </form>
  );
}
