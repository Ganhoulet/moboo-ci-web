import { ActiveForm, CreateForm, RefreshForm } from "./forms";
import { getDemo } from "./actions";

export const dynamic = "force-dynamic";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }) : "jamais");
const card = "rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200";

/** Back-office → Utilisateurs → Compte démo Moboo Pro : un agent immobilier fictif, à ouvrir devant une agence. */
export default async function DemoProPage() {
  const demo = await getDemo();
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Compte démo Moboo Pro</h1>
        <p className="text-sm text-muted">Un agent immobilier d’Abidjan au compte déjà rempli, à ouvrir devant une agence ou un agent, dans l’application ou sur app.pro.moboo.ci. L’agent, les propriétaires, les locataires, les numéros et les montants sont inventés.</p>
      </div>

      {!demo ? <p className={`${card} text-sm text-muted`}>L’état du compte n’a pas pu être chargé. Il faut la permission de gérer les utilisateurs ; sinon, réessayez dans un instant.</p> : !demo.exists ? (
        <section className={`${card} space-y-4`}>
          <p className="text-sm text-slate-700">Le compte n’existe pas encore. Choisissez son mot de passe : la connexion se fera avec l’e-mail <strong>{demo.email}</strong>.</p>
          <CreateForm />
        </section>
      ) : (
        <>
          <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">{demo.agent} · {demo.name}</h2>
                <p className="text-sm text-muted">{demo.counts.biens} biens, {demo.counts.locataires} locataires, {demo.counts.baux} baux, {demo.counts.etatsDesLieux} état des lieux signé</p>
              </div>
              <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (demo.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>{demo.active ? "Connexion ouverte" : "Connexion coupée"}</span>
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="text-muted">E-mail de connexion</dt><dd className="font-medium text-ink">{demo.email}</dd>
              <dt className="text-muted">Mot de passe</dt><dd className="text-ink">celui choisi ici par l’équipe</dd>
              <dt className="text-muted">Où l’ouvrir</dt><dd className="text-ink">application Moboo Pro, ou <a href="https://app.pro.moboo.ci" target="_blank" rel="noreferrer" className="font-semibold text-brand-800 hover:underline">app.pro.moboo.ci</a></dd>
              <dt className="text-muted">Dernière remise à neuf</dt><dd className="text-ink">{when(demo.refreshedAt)}</dd>
              <dt className="text-muted">Dernière connexion</dt><dd className="text-ink">{when(demo.lastLoginAt)}</dd>
            </dl>
          </section>
          <section className={`${card} space-y-2`}>
            <h2 className="font-semibold text-ink">L’état des lieux d’exemple</h2>
            <p className="text-sm text-slate-700">Entrée d’une locataire dans un 3 pièces de la Riviera Palmeraie : 7 pièces, photos, compteurs CIE et SODECI, 7 clés remises, signatures. Son code QR affiche « Document authentique ».</p>
            <a href={demo.edlPdfUrl} target="_blank" rel="noreferrer" className="inline-block rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Télécharger le PDF</a>
          </section>
          <section className={`${card} space-y-3`}>
            <h2 className="font-semibold text-ink">Avant un rendez-vous</h2>
            <p className="text-sm text-slate-700">La remise à neuf efface ce qui a été saisi pendant les présentations et recale les loyers, les rendez-vous et les échéances sur aujourd’hui. Elle se fait aussi toute seule chaque nuit.</p>
            <RefreshForm />
          </section>
          <section className={`${card} space-y-3`}>
            <h2 className="font-semibold text-ink">Connexion</h2>
            <p className="text-sm text-slate-700">{demo.active ? "Coupez la connexion si le mot de passe a circulé. Vous pourrez la rétablir ici." : "Personne ne peut ouvrir le compte pour le moment."}</p>
            <ActiveForm active={demo.active} />
          </section>
        </>
      )}

      <section className={`${card} text-sm text-slate-700`}>
        <h2 className="font-semibold text-ink">Ce que le compte fait et ne fait pas</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Biens, locataires, baux, loyers, relances, mandats, contrats, rendez-vous, prospects, lotissement, encaissements : tout est rempli et se manipule.</li>
          <li>Aucun SMS, WhatsApp ou e-mail n’est envoyé par Moboo.</li>
          <li>Paiement en ligne, changement de mot de passe, de forfait ou transfert du compte : refusés, avec un message clair.</li>
          <li>Les biens n’apparaissent jamais sur Moboo.ci, et leurs montants ne comptent pas dans vos chiffres.</li>
        </ul>
      </section>
    </div>
  );
}
