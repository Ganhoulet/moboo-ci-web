import Link from "next/link";
import { MobooLogo } from "./logo";
import type { ChromeContent } from "@/lib/page-blocks";
import type { SiteSettings } from "@/lib/settings";
import { menuAt, safeHref } from "@/lib/menus";
import { trackingIds, trackingOn } from "@/lib/tracking-config";
import { CookiePreferences } from "./tracking";
import { AppStoreBadges } from "./app-store-badges";
import { storeConfig } from "@/lib/app-stores";
import { supportContact } from "@/lib/support";

const isExternal = (h: string) => /^https?:\/\//.test(h);
const A = ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) =>
  isExternal(href) ? <a href={href} className={className}>{children}</a> : <Link href={href} className={className}>{children}</Link>;

/** Pied de page composé dans le back-office (Apparence → Menu et pied de page). */
export function SiteFooter({ chrome, settings }: { chrome: ChromeContent; settings: SiteSettings }) {
  const { footer } = chrome;
  const { branding, header } = settings;
  const support = supportContact(settings.legal);
  // « Besoin d’aide ? » se place sous la colonne « L’univers Moboo » (à défaut, sous la dernière).
  const univers = footer.columns.findIndex((c) => /univers/i.test(c.title));
  const helpAt = univers >= 0 ? univers : footer.columns.length - 1;
  const help = (
    <div className="mt-6 text-sm text-slate-600">
      <p className="font-semibold text-ink">Besoin d’aide ?</p>
      <ul className="mt-3 space-y-2">
        <li><span className="block">WhatsApp</span><a href={support.whatsappHref} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-slate-700 hover:text-ink hover:underline">{support.phone}</a></li>
        <li><span className="block">E-mail</span><a href={support.mailHref} className="whitespace-nowrap font-semibold text-slate-700 hover:text-ink hover:underline">{support.email}</a></li>
      </ul>
    </div>
  );
  const socials = [["Facebook", header.facebookUrl], ["Instagram", header.instagramUrl], ["TikTok", header.tiktokUrl], ["LinkedIn", header.linkedinUrl], ["YouTube", header.youtubeUrl]]
    .filter(([, u]) => u) as [string, string][];
  return (
    <footer className="mt-20 border-t border-slate-200 bg-slate-50 print:hidden">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.2fr_2fr]">
        <div>
          <MobooLogo src={branding.logoUrl} height={branding.logoHeight} alt={branding.siteName} />
          <p className="mt-3 max-w-sm text-sm text-muted">{footer.about || branding.footerTagline}</p>
          {footer.description ? <p className="mt-3 max-w-sm text-sm text-muted">{footer.description}</p> : null}
          {socials.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-ink">{n}</a>)}
            </div>
          ) : null}
          {footer.showApps ? (
            <AppStoreBadges config={storeConfig(settings.mobile_app, { play: footer.playStoreUrl, apple: footer.appStoreUrl })} source="pied-de-page" size="sm" className="mt-5" />
          ) : null}
          {footer.showApps ? (
            <Link href="/application" className="mt-3 inline-block text-sm font-semibold text-brand-800 hover:underline">Découvrir l’application Moboo.ci</Link>
          ) : null}
        </div>
        <div className={`grid grid-cols-2 gap-8 ${footer.columns.length > 4 ? "sm:grid-cols-3 xl:grid-cols-5" : "sm:grid-cols-4"}`}>
          {footer.columns.map((c, i) => (
            <div key={i}>
              <p className="text-sm font-semibold text-ink">{c.title}</p>
              <ul className="mt-3 space-y-2">
                {c.links.filter((l) => l.label && l.href).map((l, j) => <li key={j}><A href={safeHref(l.href)} className="text-sm text-slate-600 hover:text-ink hover:underline">{l.label}</A></li>)}
              </ul>
              {i === helpAt ? help : null}
            </div>
          ))}
          {helpAt < 0 ? <div>{help}</div> : null}
        </div>
      </div>
      <div className="border-t border-slate-200">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-slate-500">
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{footer.bottomText.replace("{year}", String(new Date().getFullYear()))}</span>
            {menuAt(chrome.menus, chrome.locations, "footerBottom").map((l) => (
              <A key={l.id} href={safeHref(l.href)} className="hover:text-ink hover:underline">{l.label}</A>
            ))}
            {/* Pages exigées par Google Play / l'App Store : toujours accessibles. */}
            <Link href="/agents-immobiliers" className="hover:text-ink hover:underline">Agents immobiliers</Link>
            <Link href="/professionnels" className="hover:text-ink hover:underline">Professionnels</Link>
            <Link href="/aide" className="hover:text-ink hover:underline">Aide</Link>
            <Link href="/conditions-generales" className="hover:text-ink hover:underline">Conditions</Link>
            <Link href="/confidentialite" className="hover:text-ink hover:underline">Confidentialité</Link>
            <Link href="/suppression-compte" className="hover:text-ink hover:underline">Supprimer mon compte</Link>
            {trackingOn(trackingIds(settings.tracking)) ? <CookiePreferences className="hover:text-ink hover:underline" /> : null}
          </span>
        </div>
      </div>
    </footer>
  );
}
