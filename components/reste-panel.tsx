"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { restePayeAction } from "@/app/mon-espace/reservations/actions";

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Abidjan" });

/**
 * Espace en mode « reste au propriétaire » : après la visite, le client paie le
 * reste directement au propriétaire puis le confirme ici (le propriétaire le
 * confirme aussi de son côté). Salle non conforme : litige → acompte remboursé.
 */
export function RestePanel({ bookingKey, reste }: {
  bookingKey: string;
  reste: { amount: number; recuAt: string | null; payeAt: string | null; payeMontant: number | null; canDeclare: boolean };
}) {
  const router = useRouter();
  const [montant, setMontant] = useState(String(reste.amount));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (reste.amount <= 0) return null;
  return (
    <section className="space-y-2 rounded-2xl bg-sky-50 p-4 text-sm text-sky-950 ring-1 ring-sky-200">
      <h2 className="font-bold">Reste à payer au propriétaire : {fcfa(reste.amount)}</h2>
      {reste.payeAt ? (
        <p>Vous avez confirmé avoir payé {fcfa(reste.payeMontant ?? reste.amount)} le {jour(reste.payeAt)}.
          {reste.recuAt ? " Le propriétaire a confirmé l’avoir reçu." : " En attente de la confirmation du propriétaire."}</p>
      ) : reste.recuAt ? (
        <p>Le propriétaire a confirmé avoir reçu le reste le {jour(reste.recuAt)}.</p>
      ) : (
        <p>Visitez d’abord la salle. Si elle n’est pas conforme à l’annonce, utilisez « Salle non conforme » ci-dessous : votre acompte vous est remboursé à 100 %.
          Sinon, payez le reste directement au propriétaire, puis confirmez-le ici.</p>
      )}
      {reste.canDeclare ? (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2">Montant payé
            <input value={montant} onChange={(e) => setMontant(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="input w-32" />
            FCFA
          </label>
          <button type="button" disabled={pending || !Number(montant)} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50"
            onClick={() => start(async () => {
              setErr(null);
              const r = await restePayeAction(bookingKey, Number(montant));
              if (!r.ok) setErr(r.error); else router.refresh();
            })}>
            {pending ? "Envoi…" : "J’ai payé le reste au propriétaire"}
          </button>
        </div>
      ) : null}
      {err ? <p className="font-semibold text-red-600">{err}</p> : null}
    </section>
  );
}
