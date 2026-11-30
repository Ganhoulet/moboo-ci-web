"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { fileToDataUri } from "@/lib/file-data-uri";
import type { KycOpen } from "@/app/identite/actions";

type Shot = string | null;
const MAX = 1600;

/**
 * Prise de vue : caméra du navigateur (téléphone ou webcam de l'ordinateur) ; si elle est
 * refusée ou indisponible, appareil photo du téléphone par un champ fichier.
 */
function Camera({ facing, onShot, hint }: { facing: "user" | "environment"; onShot: (uri: string) => void; hint: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [fallback, setFallback] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let s: MediaStream | null = null;
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) { setFallback(true); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((m) => {
        if (stopped) { m.getTracks().forEach((t) => t.stop()); return; }
        s = m; setStream(m);
        if (video.current) { video.current.srcObject = m; video.current.play().catch(() => undefined); }
      })
      .catch(() => setFallback(true));
    return () => { stopped = true; s?.getTracks().forEach((t) => t.stop()); };
  }, [facing]);

  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, MAX / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    onShot(c.toDataURL("image/jpeg", 0.85));
  };

  if (fallback) {
    return (
      <label className="block rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-ink ring-1 ring-slate-200">
        {hint}
        <input type="file" accept="image/*" capture={facing} className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-800"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { onShot(await fileToDataUri(f, MAX)); } catch { setErr("Photo illisible : reprenez-la."); }
          }} />
        {err ? <span className="mt-1 block text-xs text-red-600">{err}</span> : null}
      </label>
    );
  }
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl bg-slate-900">
        <video ref={video} playsInline muted className={"aspect-[4/3] w-full object-cover " + (facing === "user" ? "-scale-x-100" : "")} />
      </div>
      <p className="text-sm text-muted">{hint}</p>
      <button type="button" disabled={!stream} onClick={shoot} className="btn-primary w-full bg-brand-800 hover:bg-brand-900 disabled:opacity-60">Prendre la photo</button>
      <button type="button" onClick={() => setFallback(true)} className="block w-full text-center text-xs text-brand-800 hover:underline">La caméra ne s’affiche pas ? Utiliser l’appareil photo du téléphone</button>
    </div>
  );
}

function Preview({ uri, label, onRetake }: { uri: string; label: string; onRetake: () => void }) {
  return (
    <div className="space-y-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={uri} alt={label} className="w-full rounded-2xl ring-1 ring-slate-200" />
      <button type="button" onClick={onRetake} className="text-sm font-semibold text-brand-800 hover:underline">Reprendre la photo</button>
    </div>
  );
}

const STEPS = ["Pièce", "Recto", "Verso", "Selfie", "Envoi"];

/** Parcours sur le téléphone : pièce → recto → verso → selfie (geste demandé) → envoi. */
export function KycCapture({ info, send }: {
  info: KycOpen;
  send: (p: { docType: string; fullName: string; docNumber?: string; docExpiry?: string; front: string; back?: string; selfie: string }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [step, setStep] = useState(0);
  const [docType, setDocType] = useState(info.docTypes[0] ?? "");
  const [fullName, setFullName] = useState(info.defaultName);
  const [docNumber, setDocNumber] = useState("");
  const [docExpiry, setDocExpiry] = useState("");
  const [front, setFront] = useState<Shot>(null);
  const [back, setBack] = useState<Shot>(null);
  const [selfie, setSelfie] = useState<Shot>(null);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const passport = /passeport/i.test(docType);

  if (done) {
    return (
      <div className="mt-4 rounded-2xl bg-white p-6 shadow-card">
        <h1 className="font-display text-2xl font-extrabold text-ink">C’est envoyé ✓</h1>
        <p className="mt-2 text-muted">Votre demande est en cours d’examen par l’équipe Moboo. L’écran de départ s’est mis à jour : vous pouvez fermer cette page.</p>
        <p className="mt-2 text-sm text-muted">Une fois validée, votre identité est reconnue sur toutes les applications Moboo (Moboo.ci, Moboo Pro, Moboo Resi, Moboo Event) : inutile de recommencer ailleurs.</p>
      </div>
    );
  }

  const next = () => { setErr(null); setStep((s) => s + 1); };
  const field = "input mt-1";

  return (
    <div className="mt-2 space-y-4">
      <h1 className="font-display text-2xl font-extrabold text-ink">{info.firstName ? `${info.firstName}, vérifions votre identité` : "Vérifions votre identité"}</h1>
      <ol className="flex gap-1 text-xs font-semibold" aria-label="Étapes">
        {STEPS.map((l, i) => (
          <li key={l} className={"flex-1 rounded-full px-2 py-1 text-center " + (i === step ? "bg-brand-800 text-white" : i < step ? "bg-brand-50 text-brand-800" : "bg-slate-100 text-slate-500")}>{l}</li>
        ))}
      </ol>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        {step === 0 ? (
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (fullName.trim().length < 3) { setErr("Indiquez votre nom tel qu’il figure sur la pièce."); return; }
            if (info.requireDocNumber && (docNumber.trim().length < 4 || !docExpiry)) { setErr("Indiquez le numéro et la date d’expiration de la pièce."); return; }
            next();
          }}>
            <p className="text-sm text-muted">Préparez votre pièce d’identité originale, dans un endroit bien éclairé. Comptez 2 minutes.</p>
            <label className="block text-sm font-semibold text-ink">Type de pièce
              <select className={field} value={docType} onChange={(e) => setDocType(e.target.value)}>
                {info.docTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold text-ink">Nom complet (tel qu’il figure sur la pièce)
              <input className={field} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" maxLength={120} />
            </label>
            <label className="block text-sm font-semibold text-ink">Numéro de la pièce{info.requireDocNumber ? "" : " (facultatif)"}
              <input className={field} value={docNumber} onChange={(e) => setDocNumber(e.target.value)} maxLength={60} autoCapitalize="characters" />
            </label>
            <label className="block text-sm font-semibold text-ink">Date d’expiration{info.requireDocNumber ? "" : " (facultatif)"}
              <input type="date" className={field} value={docExpiry} onChange={(e) => setDocExpiry(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
            </label>
            <button type="submit" className="btn-primary w-full bg-brand-800 hover:bg-brand-900">Continuer</button>
          </form>
        ) : null}

        {step === 1 ? (front
          ? <><Preview uri={front} label="Recto de la pièce" onRetake={() => setFront(null)} /><button type="button" onClick={next} className="btn-primary mt-3 w-full bg-brand-800 hover:bg-brand-900">La photo est nette, continuer</button></>
          : <Camera facing="environment" onShot={setFront} hint={`Recto de votre ${docType.toLowerCase()} : posez-la à plat, cadrez-la en entier, sans reflet.`} />
        ) : null}

        {step === 2 ? (back
          ? <><Preview uri={back} label="Verso de la pièce" onRetake={() => setBack(null)} /><button type="button" onClick={next} className="btn-primary mt-3 w-full bg-brand-800 hover:bg-brand-900">La photo est nette, continuer</button></>
          : <>
            <Camera facing="environment" onShot={setBack} hint={passport ? "Passeport : photographiez la page qui suit la page photo (ou passez cette étape)." : "Retournez la pièce et photographiez le verso."} />
            {passport ? <button type="button" onClick={next} className="mt-3 block w-full text-center text-sm font-semibold text-brand-800 hover:underline">Passer cette étape</button> : null}
          </>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3">
            <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900"><strong>Geste demandé :</strong> {info.challenge}, en tenant votre pièce près de votre visage.</p>
            {selfie
              ? <><Preview uri={selfie} label="Selfie" onRetake={() => setSelfie(null)} /><button type="button" onClick={next} className="btn-primary w-full bg-brand-800 hover:bg-brand-900">Continuer</button></>
              : <Camera facing="user" onShot={setSelfie} hint="Visage bien visible, sans lunettes de soleil ni casquette. Faites le geste demandé." />}
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-3">
            <p className="text-sm text-ink"><strong>{docType}</strong> · {fullName}{docNumber ? ` · n° ${docNumber}` : ""}</p>
            <div className="grid grid-cols-3 gap-2">
              {[front, back, selfie].map((u, i) => u ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={u} alt={["Recto", "Verso", "Selfie"][i]} className="aspect-square w-full rounded-xl object-cover ring-1 ring-slate-200" />
              ) : <span key={i} className="grid aspect-square place-items-center rounded-xl bg-slate-50 text-xs text-muted ring-1 ring-slate-200">Sans verso</span>)}
            </div>
            <button type="button" disabled={pending || !front || !selfie} className="btn-primary w-full bg-accent-600 hover:bg-accent-700 disabled:opacity-50"
              onClick={() => start(async () => {
                setErr(null);
                const r = await send({ docType, fullName: fullName.trim(), docNumber: docNumber.trim() || undefined, docExpiry: docExpiry || undefined, front: front!, back: back ?? undefined, selfie: selfie! });
                if (r.ok) setDone(true); else setErr(r.error ?? "Envoi impossible.");
              })}>
              {pending ? "Envoi en cours…" : "Envoyer ma demande"}
            </button>
            <button type="button" onClick={() => setStep(1)} className="block w-full text-center text-sm text-brand-800 hover:underline">Reprendre les photos</button>
          </div>
        ) : null}
        {err ? <p className="mt-3 text-sm text-red-600">{err}</p> : null}
      </section>
      {step > 0 && step < 4 ? <button type="button" onClick={() => { setErr(null); setStep((s) => s - 1); }} className="text-sm text-muted hover:underline">← Étape précédente</button> : null}
    </div>
  );
}
