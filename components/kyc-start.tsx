"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createKycSessionAction, kycSessionStatusAction, type KycSession, type KycStatus } from "@/app/mon-espace/verification/kyc-actions";

const left = (iso: string) => Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 1000));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Parcours par QR code : « Vérifier mon identité » → QR code à scanner avec le téléphone
 * (ou « Continuer sur le web » avec la webcam). L'écran se met à jour seul jusqu'au résultat.
 */
export function KycStart() {
  const router = useRouter();
  const [session, setSession] = useState<KycSession | null>(null);
  const [st, setSt] = useState<KycStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const [pending, start] = useTransition();

  const begin = () => start(async () => {
    setErr(null); setSt(null);
    const r = await createKycSessionAction();
    if (r.ok) { setSession(r.session); setSecs(left(r.session.expiresAt)); } else setErr(r.error);
  });

  // Rafraîchissement automatique (toutes les 3 s) jusqu'à l'envoi depuis le téléphone.
  useEffect(() => {
    if (!session) return;
    let alive = true;
    const tick = async () => {
      const s = await kycSessionStatusAction(session.id);
      if (!alive || !s) return;
      setSt(s);
      if (s.status === "submitted") router.refresh();
    };
    const poll = setInterval(() => { if (document.visibilityState === "visible") tick(); }, 3000);
    const clock = setInterval(() => setSecs(left(session.expiresAt)), 1000);
    return () => { alive = false; clearInterval(poll); clearInterval(clock); };
  }, [session, router]);

  const status = st?.status ?? "created";
  if (session && status === "submitted") {
    return <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">Demande reçue depuis votre téléphone ✓ Elle est en cours d’examen : vous serez prévenu par e-mail.</p>;
  }

  return (
    <div className="space-y-3 rounded-2xl bg-white p-5 shadow-card">
      {!session || status === "expired" || status === "cancelled" ? (
        <>
          <p className="text-sm text-muted">Vous aurez besoin de votre pièce d’identité (CNI, passeport ou carte de résident) et d’un téléphone avec appareil photo. Comptez 2 minutes.</p>
          {session ? <p className="text-sm text-amber-800">Le QR code a expiré : recommencez.</p> : null}
          <button type="button" onClick={begin} disabled={pending} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-60">
            {pending ? "Préparation…" : "Vérifier mon identité"}
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={session.qr} alt="QR code à scanner avec votre téléphone" width={200} height={200} className="shrink-0 rounded-xl ring-1 ring-slate-200" />
          <div className="min-w-0 flex-1 space-y-3 text-sm">
            <p className="font-semibold text-ink">Scannez ce QR code avec l’appareil photo de votre téléphone</p>
            <ol className="list-decimal space-y-1 pl-5 text-muted">
              <li>Photo du recto, puis du verso de votre pièce.</li>
              <li>Selfie avec le geste demandé à l’écran.</li>
              <li>Envoi : cette page se met à jour toute seule.</li>
            </ol>
            <p className={status === "opened" ? "font-semibold text-brand-800" : "text-muted"}>
              {status === "opened" ? "Page ouverte sur votre téléphone : terminez les photos…" : <>En attente du téléphone · expire dans <strong>{mmss(secs)}</strong></>}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={session.url} target="_blank" rel="noopener noreferrer" className="btn-ghost px-4">Ouvrir sur mobile</a>
              <a href={session.url} className="btn-ghost px-4">Continuer sur le web</a>
            </div>
            <p className="text-xs text-muted">« Continuer sur le web » utilise la webcam de cet ordinateur. Ce lien est personnel : ne le partagez pas.</p>
          </div>
        </div>
      )}
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
    </div>
  );
}
