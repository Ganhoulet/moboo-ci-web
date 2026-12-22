"use client";

import { useFormState, useFormStatus } from "react-dom";
import { saveEventSettingsAction } from "@/app/admin/comptes/evenements/actions";

export interface EventSettings {
  depositPercent: number; optionHours: number; soldeDaysBefore: number; soldeNoticeDays: number;
  releaseHoursAfterEnd: number; freeCancelDays: number; halfCancelDays: number; halfCancelPercent: number;
  commissionPercent: number;
  directMode: number; fullOnlineOption: number; depositMinPercent: number; autoRefund: number;
  mainMode: number; mainMaxAmount: number; rechargeMin: number; soldeBas: number;
}
export interface Saison { label: string; from: string; to: string }

const FIELDS: [keyof EventSettings, string, string][] = [
  ["depositPercent", "Acompte payé en ligne", "% du prix total (modifiable salle par salle)"],
  ["depositMinPercent", "Acompte minimum", "% — jamais en dessous, même pour une salle"],
  ["optionHours", "Délai pour payer l’acompte", "heures (sinon la date est libérée)"],
  ["soldeDaysBefore", "Solde en ligne à payer au plus tard", "jours avant l’événement (mode « tout payé par Moboo »)"],
  ["soldeNoticeDays", "Lien du solde envoyé", "jours avant cette échéance (mode « tout payé par Moboo »)"],
  ["releaseHoursAfterEnd", "Part de l’hôte disponible", "heures après la fin de l’événement"],
  ["freeCancelDays", "Annulation remboursée à 100 %", "jusqu’à N jours avant"],
  ["halfCancelDays", "Annulation partiellement remboursée", "jusqu’à N jours avant"],
  ["halfCancelPercent", "Part remboursée dans ce cas", "%"],
  ["commissionPercent", "Commission Moboo (clients Moboo.ci)", "% du prix total, prise sur l’acompte ; jamais sur le lien du propriétaire"],
];

const MAIN: [keyof EventSettings, string, string][] = [
  ["mainMaxAmount", "Montant maximum", "FCFA par réservation"],
  ["rechargeMin", "Recharge minimum", "FCFA"],
  ["soldeBas", "Alerte « bientôt vide »", "FCFA : le propriétaire est prévenu en dessous"],
];

function Save() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50">{pending ? "Enregistrement…" : "Enregistrer"}</button>;
}

/** Réglages des réservations d'espaces en ligne (Moboo Event) et périodes de haute saison. */
export function EventSettingsForm({ s, saisons }: { s: EventSettings; saisons: Saison[] }) {
  const [state, action] = useFormState(saveEventSettingsAction, null);
  return (
    <form action={action} className="space-y-5">
      <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h2 className="font-bold text-ink">Mode de paiement</h2>
        <label className="block text-sm font-semibold text-ink">
          Mode par défaut
          <select name="directMode" defaultValue={String(s.directMode ?? 1)} className="input mt-1 w-full sm:w-auto">
            <option value="1">Reste payé au propriétaire : seul l’acompte passe par Moboo</option>
            <option value="0">Tout payé par Moboo : acompte puis solde en ligne</option>
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">
            Reste au propriétaire : le client paie l’acompte, visite la salle (non conforme à l’annonce → acompte remboursé à 100 %),
            puis paie le reste directement au propriétaire ; les deux le confirment. Modifiable salle par salle dans « Salles ».
          </span>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Option « tout payé par Moboo » proposée au client
          <select name="fullOnlineOption" defaultValue={String(s.fullOnlineOption ?? 1)} className="input mt-1 w-full sm:w-auto">
            <option value="1">Oui : le client peut choisir de tout payer en ligne</option>
            <option value="0">Non</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Remboursement des clients
          <select name="autoRefund" defaultValue={String(s.autoRefund ?? 1)} className="input mt-1 w-full sm:w-auto">
            <option value="1">Automatique : renvoyé sur le mobile money du client dès l’annulation</option>
            <option value="0">À la main : l’équipe rembourse elle-même</option>
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">
            Le remboursement part sur le numéro du client, chez l’opérateur avec lequel il a payé. S’il ne peut pas partir, il apparaît dans « Remboursements » pour l’équipe.
          </span>
        </label>
      </section>
      <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h2 className="font-bold text-ink">Petites réservations payées à l’arrivée</h2>
        <p className="text-xs text-muted">
          Le client paie le propriétaire en main propre. La commission est prise dans le portefeuille que le propriétaire recharge :
          mise de côté quand il accepte, prélevée avec le code du client, rendue si la réservation est annulée.
          Seulement à l’heure, au poste ou à la demi-journée. Faites valider la règle par votre comptable avant d’allumer.
        </p>
        <select name="mainMode" aria-label="Paiement à l’arrivée" defaultValue={String(s.mainMode ?? 0)} className="input w-full sm:w-auto">
          <option value="0">Éteint : tout passe par le paiement en ligne</option>
          <option value="1">Allumé : le propriétaire peut accepter un paiement à l’arrivée</option>
        </select>
        <div className="grid gap-3 sm:grid-cols-2">
          {MAIN.map(([k, label, unit]) => (
            <label key={k} className="text-sm font-semibold text-ink">
              {label}
              <span className="mt-1 flex items-center gap-2">
                <input name={k} type="number" min={0} defaultValue={s[k]} className="input w-28" />
                <span className="text-xs font-normal text-muted">{unit}</span>
              </span>
            </label>
          ))}
        </div>
      </section>
      <section className="grid gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200 sm:grid-cols-2">
        {FIELDS.map(([k, label, unit]) => (
          <label key={k} className="text-sm font-semibold text-ink">
            {label}
            <span className="mt-1 flex items-center gap-2">
              <input name={k} type="number" min={0} defaultValue={s[k]} className="input w-28" />
              <span className="text-xs font-normal text-muted">{unit}</span>
            </span>
          </label>
        ))}
      </section>
      <section className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h2 className="font-bold text-ink">Périodes de haute saison</h2>
        <p className="text-xs text-muted">
          Une période par ligne : <code>Nom | début | fin</code>. Dates <code>MM-JJ</code> pour chaque année (ex. <code>Fêtes | 12-15 | 01-05</code>)
          ou <code>AAAA-MM-JJ</code> pour une année précise (ex. Pâques). Chaque propriétaire choisit sa majoration dans Moboo Event.
        </p>
        <textarea name="saisons" rows={5} className="input w-full font-mono text-sm" defaultValue={saisons.map((x) => `${x.label} | ${x.from} | ${x.to}`).join("\n")} />
      </section>
      <div className="flex items-center gap-3">
        <Save />
        {state?.ok ? <span className="text-sm font-semibold text-emerald-700">Enregistré.</span> : null}
        {state && !state.ok ? <span className="text-sm font-semibold text-red-600">{state.error}</span> : null}
      </div>
    </form>
  );
}
