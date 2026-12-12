import Link from "next/link";
import { fcfa, type AmbassadorCard } from "@/lib/ambassador";

/** Page d'invitation d'un ambassadeur (présentation seule : la page charge la carte). */
export function AmbassadorInvite({ c, children }: { c: AmbassadorCard; children?: React.ReactNode }) {
  const a = c.ambassador;
  const signup = `/compte?${new URLSearchParams({ next: "/mon-espace", profil: "agent" })}`;
  const initials = a.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {children}
      <section className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-4">
          {a.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.avatarUrl} alt={a.name} className="h-16 w-16 rounded-full object-cover ring-2 ring-white shadow" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-700 text-xl font-bold text-white">{initials}</span>
          )}
          <div className="min-w-0">
            <p className="text-sm text-muted">Invitation de</p>
            <p className="truncate font-display text-xl font-extrabold text-ink">
              {a.name}{a.verified ? <span className="ml-1.5 align-middle text-sm text-emerald-600" title="Compte vérifié">✓</span> : null}
            </p>
            <p className="text-sm text-muted">
              Ambassadeur Moboo{a.place ? ` · ${a.place}` : ""}{a.listings ? ` · ${a.listings} annonce${a.listings > 1 ? "s" : ""} en ligne` : ""}
            </p>
          </div>
        </div>

        <h1 className="mt-6 font-display text-2xl font-extrabold text-ink sm:text-3xl">Rejoignez Moboo.ci comme agent ou agence</h1>
        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          <li>🏠 Publiez vos biens à louer et à vendre sur Moboo.ci.</li>
          <li>📲 Recevez les demandes des clients par appel et WhatsApp.</li>
          <li>📈 Suivez les vues et les contacts de chaque annonce.</li>
        </ul>

        {c.offer.welcomeCredits > 0 ? (
          <div className="mt-5 rounded-2xl bg-brand-50 p-4 text-sm text-ink ring-1 ring-brand-100">
            <p className="font-bold">🎁 Bienvenue : {fcfa(c.offer.welcomeCredits)} crédits offerts</p>
            <p className="mt-1 text-slate-700">
              Pour mettre vos annonces en avant. Ils arrivent dès que votre numéro est vérifié et que vous avez {c.offer.minListings} annonce{c.offer.minListings > 1 ? "s" : ""} en ligne
              {c.offer.paidCounts ? " (ou dès votre premier forfait)" : ""}.
            </p>
          </div>
        ) : null}

        <Link href={signup} className="mt-6 flex w-full items-center justify-center rounded-xl bg-brand-700 px-4 py-3 font-bold text-white hover:bg-brand-800">
          Créer mon compte gratuitement
        </Link>
        <p className="mt-3 text-center text-xs text-muted">
          L’invitation est réservée aux nouveaux comptes. Vous avez déjà un compte ? <Link href="/compte" className="font-semibold text-brand-800 underline">Se connecter</Link>
        </p>
        {a.profileUrl ? (
          <p className="mt-4 text-center text-sm"><Link href={a.profileUrl} className="font-semibold text-brand-800 hover:underline">Voir le profil de {a.name}</Link></p>
        ) : null}
      </section>
    </div>
  );
}
