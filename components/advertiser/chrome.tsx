import Link from "next/link";
import { MobooLogo } from "@/components/logo";
import type { SiteSettings } from "@/lib/settings";

/**
 * En-tête de l'Espace annonceur (moboo.ci/annonceurs) : produit à part, sans le menu
 * immobilier du site (ni recherche, ni « Publier », ni barre du bas).
 */
export function AdvertiserHeader({ settings, loggedIn }: { settings: SiteSettings; loggedIn: boolean }) {
  const { branding } = settings;
  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/annonceurs" aria-label="Espace annonceur" className="flex shrink-0 items-center gap-2">
          <MobooLogo src={branding.logoUrl} height={branding.logoHeight} alt={branding.siteName} tone="light" />
          <span className="rounded-full bg-accent-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-accent-700">Annonceurs</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/annonceurs#tarifs" className="hidden rounded-full px-3 py-2 text-slate-700 hover:bg-slate-100 sm:inline-flex">Tarifs</Link>
          {loggedIn ? (
            <Link href="/annonceurs/espace" className="rounded-full bg-brand-800 px-3 py-2 text-white hover:bg-brand-900 sm:px-4">Mon espace<span className="hidden sm:inline"> annonceur</span></Link>
          ) : (
            <>
              <Link href="/annonceurs/connexion" className="rounded-full px-2 py-2 text-slate-700 hover:bg-slate-100 sm:px-3">Connexion</Link>
              <Link href="/annonceurs/inscription" className="hidden rounded-full bg-accent-600 px-4 py-2 text-white hover:bg-accent-700 sm:inline-flex">Commencer</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function AdvertiserFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="print:hidden mt-16 border-t border-slate-200 bg-white">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted">
        <p>{settings.branding.siteName} — Publicité · 1 crédit = 1 FCFA · paiement Wave, Orange Money, MTN, Moov ou carte</p>
        <div className="flex gap-4">
          <Link href="/" className="hover:text-ink hover:underline">Site {settings.branding.siteName}</Link>
          <Link href="/confidentialite" className="hover:text-ink hover:underline">Confidentialité</Link>
        </div>
      </div>
    </footer>
  );
}
