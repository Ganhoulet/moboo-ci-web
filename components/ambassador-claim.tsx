"use client";

import { useEffect, useRef, useState } from "react";
import { claimAmbassadorAction } from "@/app/ambassadeur/actions";
import { fcfa } from "@/lib/ambassador";

/** Après l'inscription par un lien d'ambassadeur : rattachement + mot de bienvenue. */
export function AmbassadorClaim() {
  const done = useRef(false);
  const [res, setRes] = useState<{ ambassador?: string; welcomeCredits?: number; minListings?: number } | null>(null);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void claimAmbassadorAction().then((r) => { if (r.attached) setRes(r); }).catch(() => undefined);
  }, []);
  if (!res) return null;
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-950 ring-1 ring-emerald-200">
      <span aria-hidden>🎉</span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">Bienvenue ! Vous avez été invité par {res.ambassador}.</p>
        {res.welcomeCredits ? (
          <p className="mt-0.5">
            Publiez {res.minListings} annonce{(res.minListings ?? 0) > 1 ? "s" : ""} et vérifiez votre numéro : vous recevrez {fcfa(res.welcomeCredits)} crédits pour les mettre en avant.
          </p>
        ) : null}
      </div>
      <button type="button" onClick={() => setRes(null)} className="text-emerald-800" aria-label="Fermer">✕</button>
    </div>
  );
}
