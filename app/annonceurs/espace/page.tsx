import Link from "next/link";
import { getSession } from "@/lib/session";
import { AdvertiserHome } from "@/components/advertiser/home";

/** Tableau de bord de l'annonceur. */
export default function AdvertiserDashboard({ searchParams }: { searchParams: { bienvenue?: string } }) {
  const account = getSession()!;
  return (
    <div className="space-y-6">
      {searchParams.bienvenue ? (
        <div className="rounded-3xl bg-gradient-to-br from-accent-500 to-accent-700 p-6 text-white shadow-card">
          <p className="font-display text-2xl font-extrabold">Bienvenue{account.companyName ? `, ${account.companyName}` : ""} !</p>
          <p className="mt-2 max-w-lg text-white/90">Votre espace annonceur est prêt : rechargez vos crédits, choisissez un emplacement, envoyez votre visuel et suivez affichages et clics.</p>
          <Link href="/annonceurs/espace/publicites" className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-bold text-accent-700 transition hover:bg-accent-50">Préparer ma publicité</Link>
        </div>
      ) : (
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Bonjour{account.firstName ? `, ${account.firstName}` : ""}</h1>
          <p className="mt-1 text-sm text-muted">Vos publicités sur Moboo.ci en un coup d’œil.</p>
        </div>
      )}
      <AdvertiserHome />
    </div>
  );
}
