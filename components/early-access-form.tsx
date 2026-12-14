"use client";

import { useState, useTransition } from "react";
import { requestEarlyAccess } from "@/app/early-access-actions";
import { campaignLabel, type StoreConfig, type StorePlatform, type TesterLinks } from "@/lib/app-stores";

/**
 * Formulaire d'accès anticipé à l'app Moboo.ci (nom, WhatsApp, e-mail). Une seule
 * version pour tout le site : la fenêtre des badges (EarlyAccessDialog) et la page
 * /application. `onClose` ajoute le bouton « Fermer » après l'envoi (fenêtre).
 */
export function EarlyAccessForm({ platform, source, testers = null, onClose }: { platform: StorePlatform; source: string; testers?: TesterLinks | null; onClose?: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ios = platform === "ios";
  const steps = ios ? null : testers;

  if (waUrl && steps) return <TesterSteps links={steps} email={email.trim().toLowerCase()} waUrl={waUrl} onClose={onClose} />;
  if (waUrl) {
    return (
      <div className="py-3 text-center" role="status">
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
        {onClose ? <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Fermer</button> : null}
      </div>
    );
  }
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      setErr(null);
      start(async () => {
        const r = await requestEarlyAccess({ name, phone, email, platform, source, website, campaign: campaignLabel(window.location.search) });
        if (!r.ok) { setErr(r.error); return; }
        setWaUrl(r.whatsappUrl);
        // Avec le groupe Google, la personne continue seule : on ne l'envoie pas sur WhatsApp.
        if (steps) return;
        // Relais WhatsApp pré-rédigé vers l'équipe (comme Resi et Event) ; le bouton reste affiché si le navigateur bloque l'ouverture.
        try { window.open(r.whatsappUrl, "_blank", "noopener"); } catch { /* bouton ci-dessus */ }
      });
    }}>
      <p className="mt-1 text-sm text-muted">
        {ios
          ? "L’application n’est pas encore sur l’App Store. Inscrivez-vous : vous ferez partie des premiers à la recevoir sur votre iPhone."
          : steps
            ? "L’application est en test fermé sur Google Play. Inscrivez-vous : les deux liens pour l’installer s’affichent juste après."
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
  );
}

/** Après l'inscription Android : rejoindre le groupe Google des testeurs, puis installer. L'ordre compte pour Google Play. */
export function TesterSteps({ links, email, waUrl, onClose }: { links: TesterLinks; email: string; waUrl: string; onClose?: () => void }) {
  const [joined, setJoined] = useState(false);
  const main = "mt-3 flex w-full items-center justify-center rounded-xl px-4 py-3 text-center font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ";
  const on = "bg-brand-800 text-white hover:bg-brand-900", off = "bg-white text-brand-800 ring-1 ring-inset ring-brand-800 hover:bg-brand-50";
  return (
    <div className="py-1 text-left" role="status">
      <p className="font-display text-lg font-bold">Vous êtes inscrit. Encore deux étapes</p>
      <ol className="mt-4 space-y-5">
        <li>
          <p className="font-semibold">1. Rejoignez le groupe des testeurs</p>
          <p className="mt-1 text-sm text-muted">Connectez-vous avec <span className="break-all font-semibold text-ink">{email}</span>, touchez « Rejoindre le groupe », puis revenez sur cette page.</p>
          <a href={links.groupUrl} target="_blank" rel="noopener noreferrer" onClick={() => setJoined(true)} className={main + (joined ? off : on)}>Rejoindre le groupe</a>
        </li>
        <li>
          <p className="font-semibold">2. Installez l’application</p>
          <p className="mt-1 text-sm text-muted">Avec la même adresse, acceptez de devenir testeur, puis ouvrez Google Play.</p>
          <a href={links.testUrl} target="_blank" rel="noopener noreferrer" className={main + (joined ? on : off)}>Installer l’application</a>
        </li>
      </ol>
      <p className="mt-4 text-xs text-muted">Google Play dit que l’application n’est pas disponible ? Vérifiez l’adresse utilisée et réessayez dans quelques minutes.</p>
      <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand-800 underline underline-offset-4">Demander de l’aide sur WhatsApp</a>
      {onClose ? <button type="button" onClick={onClose} className="mt-3 block w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Fermer</button> : null}
    </div>
  );
}

const TABS: { key: StorePlatform; label: string }[] = [{ key: "android", label: "Android" }, { key: "ios", label: "iPhone" }];

/**
 * Formulaire affiché directement dans une page : choix Android ou iPhone, puis
 * l'inscription — ou le lien de la boutique dès qu'elle est ouverte dans les réglages
 * (Application mobile › Réglages › Boutiques). Les deux plateformes restent montées :
 * changer d'onglet n'efface pas la saisie.
 */
export function EarlyAccessPanel({ config, source, className = "" }: { config: StoreConfig; source: string; className?: string }) {
  const [platform, setPlatform] = useState<StorePlatform>("android");
  return (
    <div className={className}>
      <p className="text-sm font-semibold text-ink" id={`${source}-choix`}>Votre téléphone</p>
      <div role="radiogroup" aria-labelledby={`${source}-choix`} className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <label key={t.key} className={"cursor-pointer rounded-lg px-3 py-2 text-center text-sm font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 " + (platform === t.key ? "bg-white text-brand-900 shadow-sm" : "text-slate-600 hover:text-ink")}>
            <input type="radio" name={`${source}-plateforme`} value={t.key} checked={platform === t.key} onChange={() => setPlatform(t.key)} className="sr-only" />
            {t.label}
          </label>
        ))}
      </div>
      {TABS.map((t) => {
        const href = t.key === "ios" ? config.appleHref : config.playHref;
        return (
          <div key={t.key} hidden={platform !== t.key} className="relative mt-4">
            {href ? <StoreOpen platform={t.key} href={href} /> : <EarlyAccessForm platform={t.key} source={source} testers={config.testers} />}
          </div>
        );
      })}
    </div>
  );
}

function StoreOpen({ platform, href }: { platform: StorePlatform; href: string }) {
  const ios = platform === "ios";
  return (
    <div className="py-4 text-center">
      <p className="font-display text-lg font-bold">{ios ? "L’application est sur l’App Store" : "L’application est sur Google Play"}</p>
      <p className="mt-1 text-sm text-muted">Installez-la directement depuis votre {ios ? "iPhone" : "téléphone Android"}.</p>
      <a href={href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block rounded-lg focus-visible:outline focus-visible:outline-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ios ? "/badges/app-store.svg" : "/badges/google-play-fr.png"} alt={ios ? "Télécharger dans l’App Store" : "Disponible sur Google Play"} width={ios ? 120 : 646} height={ios ? 40 : 192} className="h-14 w-auto" />
      </a>
    </div>
  );
}
