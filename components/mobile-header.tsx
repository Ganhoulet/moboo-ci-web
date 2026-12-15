import Link from "next/link";
import { MobooLogo } from "./logo";
import { MobileMenu, type MenuAccount } from "./nav-menu";
import { MobileSearchReveal } from "./mobile-search-reveal";
import type { SiteSettings } from "@/lib/settings";
import type { MenuItem } from "@/lib/menus";

const BG = {
  brand: "bg-brand-800",
  accent: "bg-accent-600",
  dark: "bg-ink",
  white: "border-b border-slate-200 bg-white",
} as const;

/** Barre de recherche du téléphone : envoie vers les annonces (même recherche que l'accueil). */
function SearchPill({ placeholder }: { placeholder: string }) {
  return (
    <form action="/annonces" role="search" className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-2 shadow-sm ring-1 ring-black/5">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-accent-600" aria-hidden="true">
        <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" />
      </svg>
      <input name="q" type="search" enterKeyHint="search" placeholder={placeholder} aria-label="Rechercher une annonce"
        className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-slate-500" />
    </form>
  );
}

/**
 * En-tête du téléphone (back-office → En-têtes → Téléphone) : collé en haut pendant le défilement,
 * façon application (menu ☰ + recherche), ou logo + boutons avec la recherche dessous.
 */
export function MobileHeader({ settings, menu, actions, account }: { settings: SiteSettings; menu: MenuItem[]; actions: React.ReactNode; account?: MenuAccount | null }) {
  const { header, branding } = settings;
  const color = BG[header.mobileHeaderColor] ?? BG.brand;
  const tone = header.mobileHeaderColor === "white" ? "light" : "dark";
  // Connecté : la photo reste à côté de la recherche (sinon le profil disparaît dès que la recherche s'affiche).
  const me = account ? (
    <Link href="/mon-espace" aria-label="Mon espace" className={"grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-bold " + (tone === "dark" ? "bg-white text-brand-900" : "bg-brand-800 text-white")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {account.avatarUrl ? <img src={account.avatarUrl} alt="" className="h-full w-full object-cover" /> : account.initials}
    </Link>
  ) : null;
  const search = <><SearchPill placeholder={header.mobileSearchPlaceholder || "Commune, quartier, ville…"} />{me}</>;
  // « Au défilement » : sur l'accueil, la recherche du haut n'apparaît qu'après celle de la page.
  const reveal = header.mobileSearchReveal !== "always";
  const logo = (
    <Link href="/" aria-label="Accueil" className="shrink-0">
      <MobooLogo src={branding.logoUrl} height={Math.min(branding.logoHeight, 34)} alt={branding.siteName} tone={branding.logoUrl ? "light" : tone} />
    </Link>
  );
  if (header.mobileHeaderStyle === "logo_search") {
    return (
      <header className={`print:hidden sticky top-0 z-40 md:hidden ${color}`}>
        <div className="flex h-14 items-center justify-between gap-3 px-4">{logo}{actions}</div>
        <MobileSearchReveal reveal={reveal} search={<div className="flex min-w-0 flex-1 items-center gap-2 px-4 pb-3">{search}</div>} />
      </header>
    );
  }
  return (
    <header className={`print:hidden sticky top-0 z-40 md:hidden ${color}`}>
      <div className="flex min-h-[56px] items-center gap-3 px-4 py-2">
        {menu.length ? <MobileMenu items={menu} tone={tone} account={account ?? null} className={tone === "dark" ? "border-transparent" : ""} /> : null}
        <MobileSearchReveal reveal={reveal} search={search}
          idle={<div className="flex min-w-0 flex-1 items-center justify-between gap-3">{logo}{actions}</div>} />
      </div>
    </header>
  );
}
