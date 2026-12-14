import type { Metadata } from "next";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { loginText, type ResiLogin } from "@/lib/resi-login";
import { ChoosePassword } from "./form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choisir mon mot de passe | Moboo.ci", robots: { index: false, follow: false } };

interface Peek { firstName: string; login: ResiLogin; resi: boolean; download: string }

async function peek(token: string): Promise<{ ok: true; data: Peek } | { ok: false; error: string }> {
  try {
    const r = await fetch(`${API_URL}/site/resi-access/${encodeURIComponent(token)}`, { cache: "no-store", headers: { Accept: "application/json" } });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, data: d as Peek };
    return { ok: false, error: (Array.isArray(d?.message) ? d.message[0] : d?.message) || "Ce lien n’est plus valable." };
  } catch {
    return { ok: false, error: "Service momentanément indisponible, réessayez dans un instant." };
  }
}

/** Lien reçu par WhatsApp, SMS ou e-mail après l'activation par l'équipe : le client choisit son mot de passe. */
export default async function AccesResiPage({ params }: { params: { token: string } }) {
  const p = await peek(params.token);
  return (
    <div className="container-page max-w-md py-10">
      <p className="text-sm uppercase tracking-wide text-muted">{p.ok && p.data.resi ? "Moboo Resi" : "Moboo.ci"}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink">
        {p.ok ? `Bonjour${p.data.firstName ? ` ${p.data.firstName}` : ""}, choisissez votre mot de passe` : "Lien expiré ou déjà utilisé"}
      </h1>
      {p.ok ? (
        <>
          <p className="mt-2 text-sm text-muted">Votre identifiant : <strong className="text-ink">{loginText(p.data.login)}</strong>. Le même mot de passe servira sur Moboo.ci{p.data.resi ? " et dans l’application Moboo Resi" : ""}.</p>
          <div className="mt-6 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <ChoosePassword token={params.token} login={loginText(p.data.login)} resi={p.data.resi} download={p.data.download} />
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-3 text-sm text-muted">
          <p>{p.error}</p>
          <p>Demandez un nouveau lien à votre conseiller Moboo, ou connectez-vous avec un code reçu par SMS.</p>
          <Link href="/connexion" className="inline-block rounded-md bg-brand-700 px-4 py-2.5 font-semibold text-white hover:bg-brand-800">Me connecter</Link>
        </div>
      )}
    </div>
  );
}
