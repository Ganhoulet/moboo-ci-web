"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type BookingFlow = "page" | "steps";
export interface BookingStage {
  titre: string;
  contenu: ReactNode;
  /** Ce qui manque pour continuer ; vide ou absent = étape complète. */
  manque?: string | null;
}

/**
 * Déroulement d'une demande de réservation, au choix de l'équipe (back-office → Formulaire
 * de réservation) : tout sur une page, ou une étape à la fois avec « Suivant ».
 * Les étapes masquées restent montées : rien de ce que le client a saisi n'est perdu.
 */
export function BookingStages({ flow, etapes, total, envoi, color }: {
  flow: BookingFlow; etapes: BookingStage[];
  /** Total déjà connu, rappelé au-dessus des boutons. */
  total?: string | null;
  /** Récapitulatif, erreurs et bouton d'envoi : à la fin. */
  envoi: ReactNode;
  color?: string;
}) {
  const [i, setI] = useState(0);
  const [alerte, setAlerte] = useState(false);
  const titre = useRef<HTMLParagraphElement>(null);
  const bouge = useRef(false);
  const steps = flow === "steps";
  // Une date prise entre-temps rend une étape passée incomplète : on y ramène le client.
  const incomplete = etapes.findIndex((e) => !!e.manque);
  const n = steps && incomplete >= 0 ? Math.min(i, incomplete) : i;
  const dernier = n === etapes.length - 1;
  useEffect(() => { if (n < i) setI(n); }, [n, i]);
  useEffect(() => {
    if (!bouge.current) return;
    titre.current?.focus({ preventScroll: true });
    titre.current?.scrollIntoView({ block: "nearest" });
  }, [n]);
  if (!steps) return <>{etapes.map((e) => <div key={e.titre} className="grid gap-4">{e.contenu}</div>)}{envoi}</>;

  const aller = (k: number) => { bouge.current = true; setAlerte(false); setI(k); };
  const suivant = () => (etapes[n].manque ? setAlerte(true) : aller(n + 1));
  return (
    <div className="grid min-w-0 gap-4"
      onKeyDown={(e) => {
        // « Entrée » dans un champ passe à l'étape suivante au lieu d'envoyer la demande.
        if (e.key === "Enter" && !dernier && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); suivant(); }
      }}>
      <div>
        <div className="flex gap-1.5" aria-hidden="true">
          {etapes.map((e, k) => <span key={e.titre} className={"h-1.5 flex-1 rounded-full " + (k <= n ? "bg-accent-600" : "bg-slate-200")} />)}
        </div>
        <p ref={titre} tabIndex={-1} className="mt-3 scroll-mt-28 font-display text-lg font-bold text-ink outline-none">{etapes[n].titre}</p>
        <p className="text-xs text-muted">Étape {n + 1} sur {etapes.length}</p>
      </div>
      {etapes.map((e, k) => <div key={e.titre} className={k === n ? "grid gap-4" : "hidden"}>{e.contenu}</div>)}
      {dernier ? envoi : null}
      {alerte && etapes[n].manque ? <p role="alert" className="text-sm font-medium text-red-600">{etapes[n].manque}</p> : null}
      {!dernier && total ? <p className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="text-slate-600">Total pour l’instant</span><span className="font-bold text-ink">{total}</span></p> : null}
      <div className="flex gap-2">
        {n > 0 ? <button type="button" onClick={() => aller(n - 1)} className="h-12 rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-slate-300 hover:bg-slate-50">Retour</button> : null}
        {!dernier ? (
          <button key="suivant" type="button" onClick={suivant} style={color ? { backgroundColor: color } : undefined} className="btn-primary h-12 flex-1 bg-accent-600 text-base hover:bg-accent-700">Suivant</button>
        ) : null}
      </div>
    </div>
  );
}
