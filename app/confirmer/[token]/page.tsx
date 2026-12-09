import type { Metadata } from "next";
import { API_URL } from "@/lib/api";
import { fmtDate, type OcPublicView } from "@/lib/owner-confirm";
import { ConfirmFlow } from "./confirm-flow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ces annonces sont-elles bien les vôtres ?", robots: { index: false, follow: false } };

async function load(token: string): Promise<OcPublicView | null> {
  try {
    const r = await fetch(`${API_URL}/site/owner-confirm/${encodeURIComponent(token)}`, { cache: "no-store", headers: { Accept: "application/json" } });
    return r.ok ? ((await r.json()) as OcPublicView) : null;
  } catch {
    return null;
  }
}

/** Lien personnel reçu par WhatsApp, SMS ou e-mail : l'annonceur confirme (ou non) que les annonces sont les siennes. */
export default async function ConfirmPage({ params }: { params: { token: string } }) {
  const v = await load(params.token);
  if (!v) {
    return (
      <div className="container-page max-w-xl py-12">
        <h1 className="font-display text-2xl font-extrabold text-ink">Lien expiré ou invalide</h1>
        <p className="mt-2 text-muted">Ce lien ne fonctionne plus. Si vous avez reçu un nouveau message de Moboo.ci, utilisez le dernier lien reçu, ou contactez-nous depuis la page Aide.</p>
      </div>
    );
  }
  return (
    <div className="container-page max-w-xl py-8 sm:py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Moboo.ci · protection des visiteurs</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl">
        {v.answered ? "Merci, votre réponse est déjà enregistrée" : `${v.items.length > 1 ? "Ces annonces sont-elles" : "Cette annonce est-elle"} bien ${v.items.length > 1 ? "les vôtres" : "la vôtre"} ?`}
      </h1>
      {!v.answered ? (
        <>
          <p className="mt-2 text-muted">
            Elles sont publiées sur moboo.ci avec le numéro <span className="font-semibold text-ink">{v.phone}</span>{v.name ? <> au nom de <span className="font-semibold text-ink">{v.name}</span></> : null}.
            {v.deadline ? <> Merci de répondre avant le {fmtDate(v.deadline)}.</> : null}
          </p>
          {v.test ? <p className="mt-3 rounded-md bg-amber-50 p-2 text-xs text-amber-800">Essai : votre réponse ne changera rien sur le site.</p> : null}
          <ul className="mt-5 space-y-2">
            {v.items.map((i) => (
              <li key={i.ref} className="flex items-center gap-3 rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
                {i.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.photo} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-lg bg-slate-100 object-cover" />
                ) : <span className="h-16 w-20 shrink-0 rounded-lg bg-slate-100" />}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{i.title}</p>
                  <p className="text-xs text-muted">{i.kind === "residence" ? "Résidence meublée" : i.kind === "espace" ? "Espace événementiel" : "Annonce"}{i.place ? ` · ${i.place}` : ""}</p>
                </div>
              </li>
            ))}
            {!v.items.length ? <li className="rounded-xl bg-white p-4 text-sm text-muted ring-1 ring-slate-200">Aucune annonce en ligne pour le moment : vous pouvez quand même confirmer votre compte.</li> : null}
          </ul>
          <div className="mt-6"><ConfirmFlow token={params.token} phone={v.phone} items={v.items} test={v.test} /></div>
          <p className="mt-6 text-xs text-muted">Nous vérifions tous les annonceurs pour que les visiteurs n’appellent que les vrais propriétaires et agents. Moboo.ci ne vous demandera jamais d’argent ni de mot de passe par ce lien.</p>
        </>
      ) : <p className="mt-2 text-muted">Vous avez déjà répondu à cette demande. Merci !</p>}
    </div>
  );
}
