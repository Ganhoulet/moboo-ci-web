import type { Metadata } from "next";
import Link from "next/link";
import { AccountAvatar } from "@/components/account-avatar";
import { redirect } from "next/navigation";
import { getSession, displayName, initials } from "@/lib/session";
import { ADVERTISER_MENU, accountLabel, isAdvertiser, isPublisher } from "@/lib/accounts";
import { blockedActions, blockedActionsCss, spaceMenu } from "@/lib/member-space";
import { AccountMenuList, DashboardDrawer, DashboardSideNav, PhoneAccount } from "@/components/dashboard-nav";
import { FavoritesSync } from "@/components/favorites-sync";
import { logoutAction } from "@/app/compte/actions";
import { listMyInquiries, unreadMessages } from "./actions";
import { authedFetch } from "@/lib/server-api";
import { getSiteSettings, roleNames } from "@/lib/settings";
import type { SiteAccount } from "@/lib/api";
import { ProfileSync } from "@/components/profile-sync";
import { cookies } from "next/headers";
import { AmbassadorClaim } from "@/components/ambassador-claim";
import { AMB_COOKIE } from "@/lib/ambassador";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const snapshot = getSession();
  if (!snapshot) redirect("/compte");
  // Session réellement valide ? (compte supprimé, jeton révoqué…) → nettoyage.
  const me = await authedFetch("/site/auth/me", { method: "GET" });
  if (me.status === 401) redirect("/compte/deconnexion");
  // Profil à jour (modifié depuis un autre appareil) ; l'instantané du cookie en secours.
  const account: SiteAccount = me.ok ? (me.data as SiteAccount) : snapshot;
  // Pas encore de profil : on le choisit d'abord (l'espace en dépend).
  // Les comptes de l'équipe Moboo (admins) n'ont pas besoin de choisir un profil pour ouvrir leur espace.
  if (!account.onboarded && !account.isAdmin && !snapshot.isAdmin) redirect("/inscription");
  // Photo ou nom changés ailleurs : l'en-tête du site lit le cookie, on le remet à jour.
  const stale = me.ok && (account.avatarUrl ?? null) !== (snapshot.avatarUrl ?? null);

  const type = account.accountType ?? "particulier";
  const settings = await getSiteSettings();
  // Actions coupées ou réservées (back-office → Formulaires) : boutons masqués.
  const hideCss = blockedActionsCss(await blockedActions(type));
  const items = (await spaceMenu(type))
    .filter((i) => settings.packages.enabled || (i.key !== "forfait" && i.key !== "factures"))
    .filter((i) => i.key !== "publicite" || settings.ads.enabled !== false)
    // Vérification : seulement si activée pour ce type de compte (back-office).
    // Annonceur (meubles, banque…) : espace simplifié, sans les outils d'annonces.
    .filter((i) => !isAdvertiser(account) || (ADVERTISER_MENU as readonly string[]).includes(i.key))
    .filter((i) => i.key !== "verification" || (settings.verification.enabled && (settings.verification.types.includes(type) || (settings.verification.businessTypes ?? []).includes(type))));
  const publisher = isPublisher(type) && !isAdvertiser(account);
  // « API & intégrations » : seulement si Moboo a ouvert l'accès à ce compte.
  const apiPartner = type === "agent" || type === "entreprise" ? (await authedFetch("/site/me/api", { method: "GET" })).data?.enabled === true : false;
  const [newInquiries, unread, infos, amb] = await Promise.all([
    publisher ? listMyInquiries().then((xs) => xs.filter((q) => q.status === "new").length) : 0,
    unreadMessages(),
    authedFetch("/site/me/notices", { method: "GET" }).then((r) => (r.ok ? Number(r.data?.unread) || 0 : 0)).catch(() => 0),
    // Programme Ambassadeurs : onglet seulement s'il est allumé et que le compte y a accès.
    publisher ? authedFetch("/site/me/ambassador", { method: "GET" }).then((r) => (r.ok ? r.data : null)).catch(() => null) : null,
  ]);
  const ambassadorTab = !!amb?.enabled && !!(amb.ambassador || amb.canJoin || amb.invitedBy);
  const menu = items.filter((i) => (i.key !== "api" || apiPartner) && (i.key !== "ambassadeur" || ambassadorTab));
  const badges = { ...(newInquiries ? { demandes: newInquiries } : {}), ...(unread ? { messages: unread } : {}), ...(infos ? { infos } : {}) };
  const name = account.companyName && (type === "entreprise" || type === "agent") ? account.companyName : displayName(account);

  // Back-office, aide, déconnexion.
  const links = (
    <>
      {account.isAdmin ? (
        <Link href="/admin" className="flex items-center gap-3 rounded-xl bg-[#1f2327] px-3 py-2.5 text-sm font-semibold text-white hover:bg-black">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
          Back-office du site
        </Link>
      ) : null}
      <Link href="/aide" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-ink">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" strokeLinecap="round" /></svg>
        Centre d’aide
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Se déconnecter
        </button>
      </form>
    </>
  );
  // Page « Compte » du téléphone : photo, coordonnées, puis toutes les rubriques.
  const place = [account.commune, account.city].filter(Boolean).filter((v, i, xs) => xs.indexOf(v) === i).join(", ");
  const phoneProfile = (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-5 shadow-card">
        <div className="flex items-center gap-4">
          <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-800 text-2xl font-bold text-white"><AccountAvatar src={account.avatarUrl} initials={initials(account)} /></span>
          <div className="min-w-0">
            <h1 className="break-words font-display text-xl font-extrabold leading-tight text-ink">{name || "Mon compte"}</h1>
            <p className="mt-0.5 text-sm text-muted">{accountLabel(account, roleNames(settings))}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-1 text-sm text-slate-600">
          {account.phone ? <li>{account.phone}</li> : null}
          {account.email ? <li className="break-all">{account.email}</li> : null}
          {place ? <li>{place}</li> : null}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/mon-espace/profil" className="flex-1 whitespace-nowrap rounded-xl bg-ink px-3 py-2.5 text-center text-sm font-bold text-white">Modifier mon profil</Link>
          {publisher && account.username ? <Link href={`/pro/${account.username}`} className="flex-1 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-ink">Ma page publique</Link> : null}
        </div>
      </section>
      {publisher && (account.bio ?? "").trim().length < 80 ? (
        <Link href="/mon-espace/profil#presentation" className="block rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200">
          <p className="font-bold text-ink">Présentez-vous à vos clients</p>
          <p className="mt-0.5 text-sm text-muted">Écrivez 3 ou 4 phrases : c’est ce que les clients et Google lisent sur votre page.</p>
        </Link>
      ) : null}
      <AccountMenuList items={menu.filter((i) => i.key !== "profil")} badges={badges} />
      <div className="space-y-1">{links}</div>
    </div>
  );

  // Même contenu pour la barre latérale (bureau) et le panneau « Menu » (téléphone).
  const sidebar = (
    <>
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-800 font-bold text-white"><AccountAvatar src={account.avatarUrl} initials={initials(account)} /></span>
          <div className="min-w-0">
            <p className="truncate font-display font-bold text-ink">{name}</p>
            <p className="truncate text-xs text-muted">{accountLabel(account, roleNames(settings))}</p>
          </div>
        </div>
        {publisher && account.username ? (
          <Link href={`/pro/${account.username}`} className="mt-3 block rounded-lg bg-slate-50 px-3 py-2 text-center text-xs font-semibold text-brand-800 hover:bg-brand-50">
            Voir ma page publique ↗
          </Link>
        ) : null}
      </div>
      <DashboardSideNav items={menu} badges={badges} />
      {links}
    </>
  );

  return (
    <div className="container-page py-6 lg:py-8">
      <FavoritesSync />
      {stale ? <ProfileSync /> : null}
      {hideCss ? <style dangerouslySetInnerHTML={{ __html: hideCss }} /> : null}
      <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-8 print:block">
        {/* Barre latérale (desktop) */}
        <aside className="hidden lg:block print:!hidden">
          <div className="sticky top-24 space-y-5">
            {sidebar}
          </div>
        </aside>

        {/* Contenu */}
        <main className="min-w-0">
          <div className="lg:hidden print:hidden">
            <PhoneAccount menu={<DashboardDrawer items={menu} badges={badges}>{sidebar}</DashboardDrawer>}>{phoneProfile}</PhoneAccount>
          </div>
          {/* Inscription arrivée par le lien d'un ambassadeur : rattachement du compte. */}
          {cookies().get(AMB_COOKIE)?.value ? <AmbassadorClaim /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
