"use client";

import { useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { saveOcSettingsAction, testOcAction } from "@/app/admin/moderation/confirmation/actions";
import { OC_CHANNELS, type OcChannel, type OcSettings } from "@/lib/owner-confirm";

function Save() {
  const { pending } = useFormStatus();
  return <button className="rounded-md bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer les réglages"}</button>;
}

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block text-sm">
    <span className="font-semibold text-ink">{label}</span>
    {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
    <div className="mt-1">{children}</div>
  </label>
);

/** Réglages de la campagne + essai sur votre propre numéro. */
export function OwnerConfirmSettings({ s, channels }: { s: OcSettings; channels: Record<string, boolean> }) {
  const [state, action] = useFormState(saveOcSettingsAction, null);
  const [testChannel, setTestChannel] = useState<OcChannel>("whatsapp_manual");
  const [testPhone, setTestPhone] = useState(s.testPhone);
  const [test, setTest] = useState<{ ok: boolean; error?: string; wa?: string; link?: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <form action={action} className="space-y-5 rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Délai de réponse (jours)" hint="Après l’envoi, combien de jours pour répondre.">
            <input name="delayDays" type="number" min={3} max={60} defaultValue={s.delayDays} className="input" />
          </Field>
          <Field label="Relance (jours avant l’échéance)" hint="0 = pas de relance.">
            <input name="remindDaysBefore" type="number" min={0} max={30} defaultValue={s.remindDaysBefore} className="input" />
          </Field>
          <Field label="À l’échéance, sans réponse" hint="Rien n’est jamais supprimé : seulement masqué, et réversible.">
            <select name="expiryAction" defaultValue={s.expiryAction} className="input">
              <option value="manual">Mettre dans « Sans réponse » (l’équipe décide)</option>
              <option value="hide">Masquer automatiquement (quarantaine)</option>
            </select>
          </Field>
          <Field label="Canal par défaut">
            <select name="defaultChannel" defaultValue={s.defaultChannel} className="input">
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
              <option value="email">E-mail</option>
            </select>
          </Field>
          <Field label="Modèle WhatsApp approuvé (envoi automatique)" hint="Nom du modèle chez Meta, variables {{1}} prénom, {{2}} nombre, {{3}} lien, {{4}} date. Vide = WhatsApp à la main.">
            <input name="waTemplate" defaultValue={s.waTemplate} className="input" placeholder="moboo_confirmation_annonces" />
          </Field>
          <Field label="Numéro d’essai (le vôtre)">
            <input name="testPhone" defaultValue={s.testPhone} className="input" placeholder="07 00 00 00 00" />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="badge" defaultChecked={s.badge} /> Badge « Annonceur confirmé » sur la page publique</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="publicButton" defaultChecked={s.publicButton} /> Bouton « Ce n’est pas moi » sur les annonces et les pages d’agents</label>
        </div>
        <p className="text-xs text-muted">Dans les messages : {"{prenom}"}, {"{nombre}"} (biens), {"{lien}"} (lien personnel), {"{date}"} (échéance).</p>
        <Field label="Message de demande (WhatsApp et SMS)"><textarea name="msgFirst" rows={4} defaultValue={s.msgFirst} className="input text-sm" /></Field>
        <Field label="Message de relance"><textarea name="msgReminder" rows={3} defaultValue={s.msgReminder} className="input text-sm" /></Field>
        <Field label="Confirmation envoyée à qui répond « Non »"><textarea name="msgRefused" rows={2} defaultValue={s.msgRefused} className="input text-sm" /></Field>
        <Field label="Message après « Oui »"><textarea name="msgConfirmed" rows={2} defaultValue={s.msgConfirmed} className="input text-sm" /></Field>
        <Field label="Objet de l’e-mail"><input name="emailSubject" defaultValue={s.emailSubject} className="input" /></Field>
        <div className="flex items-center gap-3">
          <Save />
          {state?.ok ? <span className="text-sm font-semibold text-emerald-700">Enregistré ✓</span> : null}
          {state?.error ? <span className="text-sm text-red-700">{state.error}</span> : null}
        </div>
      </form>

      <aside className="h-fit space-y-3 rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="font-display text-lg font-bold text-ink">Essai sur votre numéro</h3>
        <p className="text-sm text-muted">Vous recevez le vrai message et le vrai lien. Votre réponse ne change rien sur le site (aucun masquage).</p>
        <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className="input" placeholder="Votre numéro" />
        <select value={testChannel} onChange={(e) => setTestChannel(e.target.value as OcChannel)} className="input">
          {OC_CHANNELS.map(([k, l]) => <option key={k} value={k} disabled={k !== "whatsapp_manual" && !channels[k]}>{l}{k === "whatsapp_manual" || channels[k] ? "" : " (non branché)"}</option>)}
        </select>
        <button type="button" disabled={pending} onClick={() => start(async () => setTest(await testOcAction(testChannel, testPhone)))}
          className="w-full rounded-md bg-ink px-3 py-2 font-semibold text-white disabled:opacity-50">{pending ? "Envoi…" : "Envoyer l’essai"}</button>
        {test?.error ? <p className="text-sm text-red-700">{test.error}</p> : null}
        {test?.ok && test.wa ? <a href={test.wa} target="_blank" rel="noopener noreferrer" className="block rounded-md bg-emerald-600 px-3 py-2 text-center font-semibold text-white">Ouvrir WhatsApp →</a> : null}
        {test?.ok && !test.wa ? <p className="text-sm font-semibold text-emerald-700">Essai envoyé ✓</p> : null}
        {test?.link ? <a href={test.link} target="_blank" rel="noopener noreferrer" className="block break-all text-xs text-brand-700 underline">{test.link}</a> : null}
      </aside>
    </div>
  );
}
