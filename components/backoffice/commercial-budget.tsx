"use client";

import { useState, useTransition } from "react";
import { saveBudgetAction, type OutboxSettings } from "@/app/admin/centre-commercial/actions";

type Key = keyof OutboxSettings;
const KEYS: Key[] = ["waMarketing", "waUtility", "waAuthentication", "waService", "sms", "monthlyBudget", "waDailyCap", "fromHour", "toHour"];
const toText = (s: OutboxSettings) => Object.fromEntries(KEYS.map((k) => [k, String(s[k]).replace(".", ",")])) as Record<Key, string>;

/** Budget du mois, plafond par jour, heures d'envoi et prix des messages. */
export function BudgetForm({ initial }: { initial: OutboxSettings }) {
  const [v, setV] = useState(() => toText(initial));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const field = (k: Key, label: string, unit: string, help?: string) => (
    <label className="block text-sm font-semibold text-ink" key={k}>{label}
      <span className="mt-1 flex items-center gap-2"><input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="w-32 rounded-md border border-slate-300 px-3 py-2 text-right text-sm font-normal tabular-nums" /><span className="text-sm font-normal text-muted">{unit}</span></span>
      {help ? <span className="mt-1 block text-xs font-normal text-muted">{help}</span> : null}
    </label>
  );
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await saveBudgetAction(v);
      if (r.ok && r.settings) setV(toText(r.settings));
      setMsg(r.ok ? { ok: true, text: "Enregistré." } : { ok: false, text: r.error ?? "Erreur" });
    }); }}>
      <section className="space-y-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-display font-bold text-ink">Limites des campagnes</h2>
        <p className="text-sm text-muted">Elles s’appliquent aux campagnes, relances et parcours par WhatsApp et SMS. Les codes de connexion et les messages de réservation partent toujours.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("monthlyBudget", "Budget maximum par mois", "FCFA", "Une fois atteint, les campagnes s’arrêtent. 0 : aucun maximum.")}
          {field("waDailyCap", "Personnes par WhatsApp en 24 h", "personnes", "Restez sous la limite de Meta pour que les codes de connexion passent toujours. Au-delà, l’envoi continue plus tard.")}
          {field("fromHour", "Envoyer à partir de", "heures")}
          {field("toHour", "Arrêter à", "heures", "Heure d’Abidjan. Le reste part le lendemain.")}
        </div>
      </section>
      <section className="space-y-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-display font-bold text-ink">Prix d’un message</h2>
        <p className="text-sm text-muted">Ces prix servent à estimer vos coûts. Corrigez-les avec votre facture Meta et celle de votre opérateur SMS.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("waMarketing", "WhatsApp : publicité", "FCFA", "Promotions, relances, invitations.")}
          {field("waUtility", "WhatsApp : service", "FCFA", "Réservations, paiements, rappels.")}
          {field("waAuthentication", "WhatsApp : code de connexion", "FCFA")}
          {field("waService", "WhatsApp : réponse libre", "FCFA", "Après 1 000 réponses gratuites dans le mois.")}
          {field("sms", "Un SMS de 160 caractères", "FCFA", "0 : prix inconnu, le coût des SMS n’est pas compté.")}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">Enregistrer</button>
        {msg ? <p role="status" className={"text-sm font-semibold " + (msg.ok ? "text-emerald-700" : "text-red-700")}>{msg.text}</p> : null}
      </div>
    </form>
  );
}
