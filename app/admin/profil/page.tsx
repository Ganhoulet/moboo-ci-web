import { headers } from "next/headers";
import { authedFetch } from "@/lib/server-api";
import type { SiteAccount } from "@/lib/api";
import { logoutAction } from "@/app/compte/actions";
import { GOOGLE_CLIENT_ID } from "@/lib/google";
import { TeamProfile } from "@/components/backoffice/team-profile";
import { SecuritySettings } from "@/components/security-settings";
import { TwoFactorSettings } from "@/components/two-factor-settings";

export const dynamic = "force-dynamic";

/** Mon profil : identité, e-mail, apparence et connexion du membre de l'équipe connecté. */
export default async function AdminProfile() {
  const [me, tf] = await Promise.all([
    authedFetch("/site/auth/me", { method: "GET" }),
    authedFetch("/site/auth/2fa", { method: "GET" }),
  ]);
  if (!me.ok) return <p className="text-sm text-red-600">Profil indisponible pour le moment. Rechargez la page.</p>;
  const a = me.data as SiteAccount;
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-2xl font-extrabold text-ink">Mon profil</h1>
      <p className="mt-1 text-sm text-muted">Vos informations dans l’équipe Moboo, l’apparence de votre back-office et votre façon de vous connecter.</p>
      <TeamProfile account={a} inTeam={headers().get("x-moboo-portal") === "equipe"} />
      <SecuritySettings hasPassword={!!a.hasPassword} googleLinked={!!a.googleLinked} username={a.username ?? null} email={a.email} phone={a.phone} googleClientId={GOOGLE_CLIENT_ID} />
      {tf.ok ? <div id="2fa"><TwoFactorSettings initial={tf.data} /></div> : null}
      <form action={logoutAction} className="mt-8"><button type="submit" className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Se déconnecter</button></form>
    </div>
  );
}
