import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { VerificationDeadline } from "@/components/verification-deadline";
import { AssistBanner } from "@/components/assist-banner";
import { TopBar } from "@/components/top-bar";
import { BackToTop, ClientSettings } from "@/components/site-chrome";
import { Tracking } from "@/components/tracking";
import { trackingIds, trackingOn } from "@/lib/tracking-config";
import { getSiteSettings } from "@/lib/settings";
import { getSession, initials } from "@/lib/session";
import { LiveNotifications } from "@/components/live-notifications";
import { SearchStrip } from "@/components/search-strip";
import { getTaxonomies } from "@/lib/taxonomies";
import { getChrome } from "@/lib/pages";
import { SiteFooter } from "@/components/site-footer";
import { AdvertiserFooter, AdvertiserHeader } from "@/components/advertiser/chrome";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { RouteProgress } from "@/components/route-progress";
import { zonesFrom } from "@/lib/mobile-zones";
import { menuAt, withHelpLink } from "@/lib/menus";
import { getCampaigns } from "@/lib/marketing";
import { SitePopup } from "@/components/marketing/site-popup";
import { NoticeBar, NoticePopup } from "@/components/notices/site-notices";
import { noticesForVisitor } from "@/lib/notices";
import { ActivityToasts } from "@/components/activity-toasts";
import { isOn } from "@/lib/flags";
import { headers } from "next/headers";
import { getSeoOverride, withSeoOverride } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-poppins",
  display: "swap",
});

/** Titre, description et favicon réglables dans le back-office (Logos et favicon). */
export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  // Réglages SEO de la page (back-office → Pages SEO → Pages du site).
  return withSeoOverride(headers().get("x-moboo-path") || "/", {
    title: { default: branding.seoTitle, template: `%s · ${branding.siteName}` },
    description: branding.seoDescription,
    metadataBase: new URL("https://moboo.ci"),
    ...((headers().get("x-moboo-path") || "/") === "/" ? { alternates: { canonical: "/" } } : {}),
    openGraph: {
      title: branding.seoTitle,
      description: branding.seoDescription,
      type: "website",
      locale: "fr_CI",
      siteName: branding.siteName,
      url: "https://moboo.ci" + (headers().get("x-moboo-path") || "/"),
    },
    twitter: { card: "summary_large_image", title: branding.seoTitle, description: branding.seoDescription },
    ...(branding.faviconUrl ? { icons: { icon: branding.faviconUrl, shortcut: branding.faviconUrl } } : {}),
  });
}

/** Texte SEO ajouté en bas d'une page existante (back-office → Pages SEO). */
async function SeoBottom() {
  const o = await getSeoOverride(headers().get("x-moboo-path") || "/");
  if (!o?.content) return null;
  return (
    <section className="container-page border-t border-slate-200 py-10">
      <div className="rich-text mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: o.content }} />
    </section>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, chrome, notices] = await Promise.all([getSiteSettings(), getChrome(), noticesForVisitor()]);
  const { general, header } = settings;
  const tracking = trackingIds(settings.tracking);
  // Espace annonceur (moboo.ci/annonceurs) : en-tête et pied de page à part, sans le menu immobilier.
  const advertiser = /^\/annonceurs(\/|$)/.test(headers().get("x-moboo-path") || "");
  const session = getSession();
  const tabAccount = session ? { avatarUrl: session.avatarUrl ?? null, initials: initials(session) } : null;
  return (
    <html lang="fr" className={`${inter.variable} ${poppins.variable}`}>
      <body className="min-h-screen font-sans" style={{ ["--container-max" as string]: `${general.containerWidth}px`, ["--m-card" as string]: `${Math.min(95, Math.max(45, Number(header.mobileCardWidth) || 70))}%` }}>
        {/* Téléphone : taille de tout le site (textes, cartes, espacements en rem), réglée dans le back-office. */}
        <style>{`@media (max-width: 767px) { html { font-size: ${["13", "14", "15", "16", "17"].includes(String(header.mobileTextSize)) ? header.mobileTextSize : "15"}px; } }`}</style>
        <Suspense fallback={null}><RouteProgress /></Suspense>
        <ClientSettings favoritesLoginRequired={general.favoritesLoginRequired} loggedIn={!!getSession()} />
        {notices.bandeau.length ? <NoticeBar items={notices.bandeau} /> : null}
        {header.topBarEnabled && (header.topBarText || header.topBarPhone || header.topBarEmail) ? <TopBar h={header} /> : null}
        <AssistBanner />
        <Suspense fallback={null}><VerificationDeadline /></Suspense>
        {advertiser ? <AdvertiserHeader settings={settings} loggedIn={!!getSession()} /> : <SiteHeader settings={settings} nav={{ items: withHelpLink(menuAt(chrome.menus, chrome.locations, "header")), mobile: withHelpLink(menuAt(chrome.menus, chrome.locations, "mobile")), style: chrome.menuStyle }} />}
        {!advertiser && settings.search.headerSearch !== "none" ? <SearchStrip phoneHidden={header.mobileHeaderStyle !== "classic"} variant={settings.search.headerSearch} pages={settings.search.headerSearchPages} types={(await getTaxonomies()).type} /> : null}
        <main>{children}</main>
        {advertiser ? null : <SeoBottom />}
        {advertiser ? <AdvertiserFooter settings={settings} /> : <SiteFooter chrome={chrome} settings={settings} />}
        {!advertiser && header.mobileBottomBar ? <MobileTabBar items={header.mobileBottomBarItems} style={header.mobileBottomBarStyle} color={header.mobileBottomBarColor} account={tabAccount} zones={zonesFrom(header.mobileBottomBarZones, ["home", "results", "pros", "account", "content"])} /> : null}
        {general.backToTop ? <BackToTop /> : null}
        {trackingOn(tracking) ? <Suspense fallback={null}><Tracking ids={tracking} text={settings.tracking.consentText} /></Suspense> : null}
        {/* Une information ciblée ouverte passe avant la pop-up marketing (jamais deux fenêtres à la fois). */}
        {notices.popup.length ? <NoticePopup items={notices.popup} /> : null}
        {advertiser ? null : <SitePopup items={await getCampaigns("site_popup")} loggedIn={!!getSession()} />}
        {(await isOn("signaux.toasts")) ? <ActivityToasts /> : null}
        {/* Temps réel : une seule connexion par onglet (les cloches lisent son compteur). */}
        {getSession() ? <LiveNotifications /> : null}
      </body>
    </html>
  );
}
