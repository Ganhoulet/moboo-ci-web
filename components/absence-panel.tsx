"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { jeSuisVenuAction } from "@/app/mon-espace/reservations/actions";

/** Le propriétaire a signalé une absence : le client peut dire qu'il est bien venu. */
export function AbsencePanel({ bookingKey, conteste }: { bookingKey: string; conteste: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="space-y-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
      <h2 className="font-bold">Le propriétaire indique que vous n’êtes pas venu</h2>
      {conteste ? <p>Vous avez répondu que vous êtes bien venu. L’équipe Moboo vérifie et vous appelle si besoin.</p> : (
        <>
          <p>Si vous êtes bien venu, dites-le-nous : l’équipe Moboo vérifie.</p>
          <button type="button" disabled={pending} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50"
            onClick={() => start(async () => {
              setErr(null);
              const r = await jeSuisVenuAction(bookingKey);
              if (!r.ok) setErr(r.error); else router.refresh();
            })}>
            {pending ? "Envoi…" : "Je suis bien venu"}
          </button>
        </>
      )}
      {err ? <p className="font-semibold text-red-600">{err}</p> : null}
    </section>
  );
}
