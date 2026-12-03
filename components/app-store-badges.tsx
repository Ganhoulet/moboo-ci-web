"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { requestEarlyAccess } from "@/app/early-access-actions";
import type { StoreConfig, StorePlatform } from "@/lib/app-stores";

/**
 * Badges officiels Google Play et App Store de l'app Moboo.ci.
 * Test fermé : Google Play ouvre le formulaire d'accès anticipé (Android) ;
 * App Store porte « Bientôt disponible » et ouvre le même formulaire (iPhone).
 * Réglages : Application mobile › Réglages › Boutiques.
 */
export function AppStoreBadges({ config, source, size = "md", className = "" }: { config: StoreConfig; source: string; size?: "sm" | "md"; className?: string }) {
  const [open, setOpen] = useState<StorePlatform | null>(null);
  const h = size === "sm" ? "h-10" : "h-12";
  const play = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/badges/google-play-fr.png" alt="Disponible sur Google Play" className={`${h} w-auto`} width={646} height={192} />
  );
  const apple = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/badges/app-store.svg" alt="Télécharger dans l’App Store" className={`${h} w-auto`} width={120} height={40} />
  );
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {config.playHref ? (
        <a href={config.playHref} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg focus-visible:outline focus-visible:outline-2">{play}</a>
      ) : (
        <button type="button" onClick={() => setOpen("android")} className="inline-block rounded-lg focus-visible:outline focus-visible:outline-2" aria-haspopup="dialog">{play}</button>
      )}
      {config.appleHref ? (
        <a href={config.appleHref} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg focus-visible:outline focus-visible:outline-2">{apple}</a>
      ) : (
        <button type="button" onClick={() => setOpen("ios")} className="relative inline-block rounded-lg focus-visible:outline focus-visible:outline-2" aria-haspopup="dialog" aria-label="App Store : bientôt disponible, s’inscrire pour l’accès anticipé">
          <span className="block opacity-70">{apple}</span>
          <span className="absolute -right-2 -top-3.5 whitespace-nowrap rounded-full bg-accent-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">Bientôt disponible</span>
        </button>
      )}
      {/* Portail : la fenêtre passe au-dessus de l’en-tête, quel que soit le bloc qui contient les boutons. */}
      {open ? createPortal(<EarlyAccessDialog platform={open} source={source} onClose={() => setOpen(null)} />, document.body) : null}
    </div>
  );
}

function EarlyAccessDialog({ platform, source, onClose }: { platform: StorePlatform; source: string; onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ios = platform === "ios";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="ea-title" onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-left text-ink shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p id="ea-title" className="font-display text-lg font-bold">{ios ? "L’app Moboo.ci arrive sur iPhone" : "Accès anticipé à l’app Moboo.ci"}</p>
          <button type="button" aria-label="Fermer" onClick={onClose} className="text-2xl leading-none text-slate-400 hover:text-ink">×</button>
        </div>
        {waUrl ? (
          <div className="py-3 text-center">
            <p className="text-3xl">✅</p>
            <p className="mt-2 font-display text-lg font-bold">Vous êtes inscrit !</p>
            <p className="mt-1 text-sm text-muted">
              {ios
                ? "Vous serez parmi les premiers prévenus dès que l’application sera disponible sur l’App Store."
                : "Vous ferez partie des premiers à recevoir la version anticipée. Nous ajoutons votre adresse Gmail aux testeurs Google Play, puis nous vous envoyons le lien d’installation."}
            </p>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:brightness-95">
              Envoyer ma demande sur WhatsApp
            </a>
            <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Fermer</button>
          </div>
        ) : (
          <form noValidate onSubmit={(e) => {
            e.preventDefault();
            setErr(null);
            start(async () => {
              const r = await requestEarlyAccess({ name, phone, email, platform, source, website });
              if (!r.ok) { setErr(r.error); return; }
              setWaUrl(r.whatsappUrl);
              // Relais WhatsApp pré-rédigé vers l'équipe (comme Resi et Event) ; le bouton reste affiché si le navigateur bloque l'ouverture.
              try { window.open(r.whatsappUrl, "_blank", "noopener"); } catch { /* bouton ci-dessus */ }
            });
          }}>
            <p className="mt-1 text-sm text-muted">
              {ios
                ? "L’application n’est pas encore sur l’App Store. Inscrivez-vous : vous ferez partie des premiers à la recevoir sur votre iPhone."
                : "L’application est en test fermé sur Google Play. Inscrivez-vous : vous ferez partie des premiers à recevoir la version anticipée."}
            </p>
            <label className="mt-4 block text-sm font-semibold">Nom et prénom
              <input value={name} onChange={(e) => setName(e.target.value)} className="input mt-1" autoComplete="name" maxLength={120} required />
            </label>
            <label className="mt-3 block text-sm font-semibold">Numéro WhatsApp ou téléphone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input mt-1" type="tel" inputMode="tel" autoComplete="tel" placeholder="07 00 00 00 00" maxLength={40} required />
            </label>
            <label className="mt-3 block text-sm font-semibold">{ios ? "Adresse e-mail" : "Adresse Gmail"}
              <input value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1" type="email" inputMode="email" autoComplete="email" placeholder={ios ? "vous@exemple.com" : "vous@gmail.com"} maxLength={160} required />
            </label>
            <p className="mt-1 text-xs text-muted">
              {ios
                ? "Nous vous écrirons à cette adresse dès la sortie sur l’App Store."
                : "Important : pour le test fermé, Google Play n’accepte que l’adresse Gmail de votre compte Google (celle de votre téléphone Android)."}
            </p>
            {/* Piège à robots : invisible pour un humain. */}
            <input value={website} onChange={(e) => setWebsite(e.target.value)} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            {err ? <p className="mt-3 text-sm text-red-600" role="alert">{err}</p> : null}
            <button disabled={pending} className="btn-primary mt-4 w-full bg-brand-800 hover:bg-brand-900 disabled:opacity-60">{pending ? "Envoi…" : "M’inscrire à l’accès anticipé"}</button>
            <p className="mt-2 text-center text-xs text-muted">Vos coordonnées servent uniquement à vous donner accès à l’application.</p>
          </form>
        )}
      </div>
    </div>
  );
}
