import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginPanel } from "@/components/login-panel";
import { GOOGLE_CLIENT_ID } from "@/lib/google";
import { getSiteSettings } from "@/lib/settings";
import { firebaseConfigFrom } from "@/lib/firebase-phone";

export const metadata: Metadata = { title: "Connexion — Espace annonceur", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Connexion à l'Espace annonceur (même compte Moboo.ci, mais on arrive dans l'espace publicité). */
export default async function AdvertiserLogin() {
  const account = getSession();
  if (account) redirect(account.onboarded ? "/annonceurs/espace" : "/annonceurs/inscription");
  const { auth } = await getSiteSettings();
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Connexion à l’espace annonceur</h1>
        <p className="mt-2 text-muted">Retrouvez vos publicités, vos crédits, vos factures et vos statistiques.</p>
        <div className="mt-6 rounded-2xl bg-white p-6 shadow-card">
          <LoginPanel
            googleClientId={auth.loginGoogle ? GOOGLE_CLIENT_ID : undefined}
            methods={{ phone: auth.loginPhone, password: auth.loginPassword }}
            firebase={firebaseConfigFrom(auth)}
            next="/annonceurs/espace"
          />
        </div>
        <div className="mt-5 rounded-2xl border border-accent-200 bg-accent-50 p-5 text-center">
          <p className="font-semibold text-ink">Pas encore de compte annonceur ?</p>
          <p className="mt-1 text-sm text-slate-600">Gratuit, en une minute, sans annonce à publier.</p>
          <Link href="/annonceurs/inscription" className="btn-primary mt-3 bg-accent-600 hover:bg-accent-700">Créer mon compte annonceur</Link>
        </div>
      </div>
    </div>
  );
}
