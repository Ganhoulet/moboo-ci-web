"use client";

import { useEffect, useState, type ReactNode } from "react";
import { proInviteAction, type ProInviteCheck } from "@/app/pro-reviews-actions";
import { ProReviewForm } from "./pro-review-form";

/**
 * Lien d'invitation reçu par e-mail, WhatsApp ou SMS : /pro/<identifiant>?avis=1&t=<jeton>.
 * Le formulaire d'avis s'ouvre directement, sans connexion. Sans jeton, ?avis=1 fait
 * seulement défiler jusqu'aux avis et le bloc habituel (children) est affiché.
 */
export function ProInvite({ refId, path, children }: { refId: string; path: string; children: ReactNode }) {
  const [token, setToken] = useState("");
  const [check, setCheck] = useState<ProInviteCheck | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("avis") !== "1") return;
    const t = q.get("t") ?? "";
    // La page finit de se charger (photos, carte) : on y revient plusieurs fois, les dernières sans animation.
    const timers = [0, 500, 1200, 2200, 3500].map((ms, i) => window.setTimeout(() => {
      document.getElementById(t ? "donner-mon-avis" : "avis")?.scrollIntoView({ behavior: i < 2 ? "smooth" : "auto", block: "start" });
    }, ms));
    if (t) { setToken(t); proInviteAction(refId, t).then(setCheck).catch(() => setCheck({ eligible: false, certified: false, reason: "Lien d’avis invalide.", client_nom: "", qualites: [], projets: [] })); }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [refId]);

  if (!token) return <>{children}</>;
  if (!check) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Ouverture de votre formulaire d’avis…</p>;
  if (!check.eligible) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-900">{check.reason ?? "Lien d’avis invalide."}</p>
        {children}
      </div>
    );
  }
  return (
    <div className="space-y-3 scroll-mt-24">
      {check.client_nom ? <p className="text-sm font-semibold text-ink">Bonjour {check.client_nom}, merci de prendre une minute.</p> : null}
      <ProReviewForm refId={refId} path={path} qualities={check.qualites} projects={check.projets} initial={null} certified={check.certified} token={token} deal={check.affaire ?? null} />
    </div>
  );
}
