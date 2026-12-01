import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { SignupWizard } from "@/components/signup-wizard";
import { getSiteSettings } from "@/lib/settings";
import { firebaseConfigFrom } from "@/lib/firebase-phone";
import { isAdvertiser } from "@/lib/accounts";

export const metadata: Metadata = { title: "Créer mon compte annonceur", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Inscription annonceur : pas de choix de type de compte (propriétaire, agent, agence…).
 * Seulement l'entreprise, le secteur, le contact et le code reçu par SMS.
 */
export default async function AdvertiserSignup() {
  const account = getSession();
  // Déjà annonceur (ou pro qui a déjà son compte) : directement dans l'espace.
  if (account?.onboarded && (isAdvertiser(account) || ["agent", "entreprise", "proprietaire"].includes(account.accountType ?? ""))) redirect("/annonceurs/espace");
  const settings = await getSiteSettings();
  const mode = account ? "complete" : "signup";
  if (mode === "signup" && !settings.auth.signupEnabled) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink">Inscriptions momentanément fermées</h1>
        <Link href="/annonceurs/connexion" className="btn-primary mt-6 inline-flex bg-brand-800 hover:bg-brand-900">Se connecter</Link>
      </div>
    );
  }
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-xl">
        <span className="chip bg-accent-50 text-accent-700">Gratuit · 1 minute · sans annonce à publier</span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">Créer mon compte annonceur</h1>
        <p className="mt-2 text-muted">Meubles, électroménager, déménagement, banque, assurance, fibre, agence de communication… Faites connaître vos produits là où les Ivoiriens cherchent leur logement.</p>
        <div className="mt-6 rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <SignupWizard mode={mode} advertiser next="/annonceurs/espace?bienvenue=1"
            initial={{ accountType: "entreprise", accountSubtype: "annonceur", companyName: account?.companyName ?? "", firstName: account?.firstName ?? "", lastName: account?.lastName ?? "", email: account?.email ?? "", username: account?.username ?? "" }}
            firebase={firebaseConfigFrom(settings.auth)} />
        </div>
        {mode === "signup" ? <p className="mt-4 text-center text-sm text-muted">Déjà un compte ? <Link href="/annonceurs/connexion" className="font-semibold text-brand-800 hover:underline">Se connecter</Link></p> : null}
      </div>
    </div>
  );
}
