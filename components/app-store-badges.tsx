"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { EarlyAccessForm } from "./early-access-form";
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
    <img src="/badges/google-play-fr.png" alt="Disponible sur Google Play" className={`${h} w-auto`} width={646} height={192} loading="lazy" />
  );
  const apple = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/badges/app-store.svg" alt="Télécharger dans l’App Store" className={`${h} w-auto`} width={120} height={40} loading="lazy" />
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
      {open ? createPortal(<EarlyAccessDialog platform={open} source={source} testers={config.testers} onClose={() => setOpen(null)} />, document.body) : null}
    </div>
  );
}

function EarlyAccessDialog({ platform, source, testers, onClose }: { platform: StorePlatform; source: string; testers: StoreConfig["testers"]; onClose: () => void }) {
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
        <EarlyAccessForm platform={platform} source={source} testers={testers} onClose={onClose} />
      </div>
    </div>
  );
}
