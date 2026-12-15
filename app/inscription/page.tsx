import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/two-factor";
import { getSession } from "@/lib/session";
import { SignupWizard } from "@/components/signup-wizard";
import type { AccountType } from "@/lib/accounts";
import Link from "next/link";
import { logoutAction } from "@/app/compte/actions";
import { getSiteSettings, roleName } from "@/lib/settings";
import { firebaseConfigFrom } from "@/lib/firebase-phone";

export const metadata: Metadata = {
  title: "Créer un compte",
  description:
    "Créez votre compte Moboo.ci : particulier, propriétaire, agent immobilier, agence ou promoteur, hôte de résidences meublées et d'espaces.",
};

export const dynamic = "force-dynamic";

export default async function InscriptionPage({ searchParams }: { searchParams: { profil?: string; next?: string; type?: string; tel?: string } }) {
  const account = getSession();
  // Suite du parcours après l'inscription (ex. publier une annonce depuis /publier).
  // Annonceurs : inscription à part (Espace annonceur), sans choix du type de compte.
  if (searchParams.type === "annonceur") redirect("/annonceurs/inscription");
  const next = searchParams.next ? safeNext(searchParams.next) : undefined;
  // Compte déjà configuré : l'inscription n'a plus lieu d'être (sauf changement de profil).
  if ((account?.onboarded || account?.isAdmin) && searchParams.profil !== "modifier") redirect(next ?? "/mon-espace");
  // Profil choisi sur la page « Publier » : propriétaire, agent ou agence.
  const preset = ({ proprietaire: "proprietaire", agent: "agent", agence: "entreprise" } as Record<string, AccountType>)[searchParams.type ?? ""];

  const mode = account ? "complete" : "signup";
  const settings = await getSiteSettings();
  const { auth } = settings;
  if (mode === "signup" && !auth.signupEnabled) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink">Inscriptions momentanément fermées</h1>
        <p className="mx-auto mt-2 max-w-md text-muted">Vous avez déjà un compte ? Connectez-vous.</p>
        <Link href="/compte" className="btn-primary mt-6 inline-flex bg-brand-800 hover:bg-brand-900">Se connecter</Link>
      </div>
    );
  }
  const initial = account
    ? {
        accountType: (preset ?? (account.onboarded ? account.accountType : undefined)) as AccountType | undefined,
        accountSubtype: account.accountSubtype ?? undefined,
        accountRole: account.accountRole ?? undefined,
        companyName: account.companyName ?? "",
        commune: account.commune ?? "",
        firstName: account.firstName ?? "",
        lastName: account.lastName ?? "",
        username: account.username ?? "",
        email: account.email ?? "",
      }
    : preset || searchParams.tel
      ? { ...(preset ? { accountType: preset } : {}), ...(searchParams.tel ? { phone: searchParams.tel.replace(/[^\d+ ]/g, "").slice(0, 20) } : {}) }
      : undefined;

  return (
    <div className="relative overflow-hidden">
      {/* Fond décoratif */}
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-accent-100 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 top-40 h-72 w-72 rounded-full bg-brand-100 blur-3xl" />

      <div className="container-page relative py-10">
        <div className="mx-auto max-w-xl">
          <span className="chip bg-accent-50 text-accent-700">
            {mode === "signup" ? "Inscription gratuite · 1 minute" : "Votre profil Moboo.ci"}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {mode === "signup" ? "Créer mon compte" : "Choisir mon profil"}
          </h1>
          <p className="mt-2 text-muted">
            {mode === "signup"
              ? "Particulier, propriétaire, agent, entreprise ou hôte : votre espace s'adapte à vous."
              : "Dites-nous qui vous êtes : votre espace Moboo.ci s'adapte à votre activité."}
          </p>
          <div className="mt-6 rounded-3xl bg-white p-6 shadow-card sm:p-8">
            <SignupWizard mode={mode} initial={initial} next={next}
              // Changement de rôle après l'inscription : seulement si le back-office l'autorise.
              allowedTypes={account?.onboarded && !auth.profileRoleChange ? [account.accountType ?? "particulier"] : auth.signupAccountTypes}
              roleSelect={mode === "complete" || auth.signupRoleSelect}
              roleLabels={Object.fromEntries(["particulier", "proprietaire", "agent", "entreprise", "etablissement"].map((k) => [k, roleName(settings, k)]))}
              firebase={firebaseConfigFrom(auth)} />
          </div>
          {/* Connecté mais sans profil : on peut toujours se déconnecter (ou changer de compte). */}
          {account ? (
            <form action={logoutAction} className="mt-4 text-center">
              <button type="submit" className="text-sm font-semibold text-slate-500 underline hover:text-red-600">Se déconnecter</button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
