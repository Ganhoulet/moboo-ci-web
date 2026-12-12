"use client";

import { useEffect, useRef } from "react";
import { recordVisitAction } from "@/app/ambassadeur/actions";

/** Enregistre le clic sur le lien d'invitation (une fois par affichage). */
export function VisitRecorder({ code, src }: { code: string; src: string | null }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void recordVisitAction(code, src).catch(() => undefined);
  }, [code, src]);
  return null;
}
