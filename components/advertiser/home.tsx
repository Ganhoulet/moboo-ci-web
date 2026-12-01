import Link from "next/link";
import { StatCard } from "@/components/dashboard-ui";
import { getAdsOverview } from "@/app/mon-espace/publicite/actions";

/** Accueil d'un annonceur : solde, publicités en cours, raccourcis. */
export async function AdvertiserHome() {
  const data = await getAdsOverview();
  const live = (data?.campaigns ?? []).filter((c) => c.active && c.review === "approved" && c.endsAt && new Date(c.endsAt) > new Date());
  const pending = (data?.campaigns ?? []).filter((c) => c.review === "pending").length;
  const views = (data?.campaigns ?? []).reduce((n, c) => n + c.views, 0);
  const clicks = (data?.campaigns ?? []).reduce((n, c) => n + c.clicks, 0);
  const shortcuts = [
    { href: "/annonceurs/espace/publicites", title: "Préparer une publicité", text: "Accueil, fiches d’annonces, meublés, guides, espace pro, e-mails : formats standards, ciblage par zone." },
    { href: "/annonceurs/espace/fiche", title: "Ma mini-page entreprise", text: "Logo, photos, téléphone, WhatsApp : votre carte « Sponsorisé » entre les annonces et vos demandes de devis." },
    { href: "/annonceurs/espace/credits", title: "Recharger mes crédits", text: "Wave, Orange Money, MTN, Moov ou carte : 1 crédit = 1 FCFA, bonus sur les grosses recharges." },
    { href: "/annonceurs#tarifs", title: "Emplacements et tarifs", text: "Voir tous les formats, les prix et l’offre de lancement." },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Crédits" value={(data?.balance ?? 0).toLocaleString("fr-FR")} />
        <StatCard label="Publicités en ligne" value={String(live.length)} />
        <StatCard label="En validation" value={String(pending)} />
        <StatCard label="Affichages / clics" value={`${views.toLocaleString("fr-FR")} / ${clicks.toLocaleString("fr-FR")}`} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {shortcuts.map((x) => (
          <Link key={x.href} href={x.href} className="rounded-2xl bg-white p-5 shadow-card transition hover:shadow-lg">
            <p className="font-display font-bold text-ink">{x.title} ›</p>
            <p className="mt-1 text-sm text-muted">{x.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

