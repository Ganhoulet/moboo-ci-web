import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, displayName, initials } from "@/lib/session";
import { AD_SECTORS, isAdvertiser, type DashItem } from "@/lib/accounts";
import { DashboardDrawer, DashboardSideNav } from "@/components/dashboard-nav";
import { logoutAction } from "@/app/compte/actions";
import { unreadMessages } from "@/app/mon-espace/actions";
import { authedFetch } from "@/lib/server-api";
import type { SiteAccount } from "@/lib/api";

export const metadata: Metadata = { title: "Espace annonceur", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Menu de l'Espace annonceur (icônes reprises de l'espace compte). */
const MENU: DashItem[] = [
  { key: "tableau", href: "/annonceurs/espace", label: "Tableau de bord", types: "all" },
  { key: "publicite", href: "/annonceurs/espace/publicites", label: "Mes publicités", types: "all" },
  { key: "forfait", href: "/annonceurs/espace/credits", label: "Crédits", types: "all" },
  { key: "factures", href: "/annonceurs/espace/factures", label: "Factures", types: "all" },
  { key: "pagepro", href: "/annonceurs/espace/fiche", label: "Ma fiche entreprise", types: "all" },
  { key: "messages", href: "/annonceurs/espace/messages", label: "Messages", types: "all" },
  { key: "profil", href: "/annonceurs/espace/compte", label: "Mon compte", types: "all" },
];

/**
 * Espace annonceur : publicités, crédits, factures, fiche entreprise. Même compte Moboo.ci
 * que le reste du site (crédits, paiements Jèko, factures communes), présenté à part.
 */
export default async function AdvertiserSpaceLayout({ children }: { children: React.ReactNode }) {
  const snapshot = getSession();
  if (!snapshot) redirect("/annonceurs/connexion");
  const me = await authedFetch("/site/auth/me", { method: "GET" });
  if (me.status === 401) redirect("/compte/deconnexion?next=/annonceurs/connexion");
  const account: SiteAccount = me.ok ? (me.data as SiteAccount) : snapshot;
  if (!account.onboarded) redirect("/annonceurs/inscription");
  // Particulier ou hôte : on complète d'abord le profil annonceur (entreprise, secteur).
  if (!isAdvertiser(account) && !["agent", "entreprise", "proprietaire"].includes(account.accountType ?? "")) redirect("/annonceurs/inscription");
  const unread = await unreadMessages().catch(() => 0);
  const name = account.companyName || displayName(account);
  const sector = isAdvertiser(account) ? AD_SECTORS.find((s) => s.key === account.accountRole)?.label ?? "Annonceur" : "Compte professionnel";

  const sidebar = (
    <>
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          {account.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={account.avatarUrl} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-800 font-bold text-white">{initials(account)}</span>
          )}
          <div className="min-w-0">
            <p className="truncate font-display font-bold text-ink">{name}</p>
            <p className="truncate text-xs text-muted">{sector}</p>
          </div>
        </div>
      </div>
      <DashboardSideNav items={MENU} badges={unread ? { messages: unread } : {}} />
      {!isAdvertiser(account) ? (
        <Link href="/mon-espace" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-ink">← Mon espace immobilier</Link>
      ) : null}
      <form action={logoutAction}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Se déconnecter
        </button>
      </form>
    </>
  );

  return (
    <div className="container-page py-6 lg:py-8">
      <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-8 print:block">
        <aside className="hidden lg:block print:!hidden">
          <div className="sticky top-24 space-y-5">{sidebar}</div>
        </aside>
        <div className="min-w-0">
          <div className="mb-5 lg:hidden print:hidden">
            <DashboardDrawer title="Espace annonceur" items={MENU} badges={unread ? { messages: unread } : {}}>{sidebar}</DashboardDrawer>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
