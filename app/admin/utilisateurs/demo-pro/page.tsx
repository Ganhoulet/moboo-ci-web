import { ActiveForm, CreateForm, RefreshForm } from "./forms";
import { getDemo, type DemoProfile, type DemoStatus } from "./actions";

export const dynamic = "force-dynamic";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }) : "jamais");
const card = "rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200";

/** Un compte démo : création, identifiants, PDF d'exemple, remise à neuf, connexion. */
function DemoBlock({ demo, profile }: { demo: DemoStatus | null; profile: DemoProfile }) {
  const agence = profile === "agence";
  if (!demo) return <p className={`${card} text-sm text-muted`}>L’état du compte n’a pas pu être chargé. Il faut la permission de gérer les utilisateurs ; sinon, réessayez dans un instant.</p>;
  if (!demo.exists) {
    return (
      <section className={`${card} space-y-4`}>
        <p className="text-sm text-slate-700">
          {agence
            ? <>Les comptes n’existent pas encore. Choisissez <strong>un seul</strong> mot de passe : il servira aux trois connexions (agence, propriétaire, locataire).</>
            : <>Le compte n’existe pas encore. Choisissez son mot de passe : la connexion se fera avec l’e-mail <strong>{demo.email}</strong>.</>}
        </p>
        <CreateForm profile={profile} />
      </section>
    );
  }
  const logins = demo.logins?.length ? demo.logins : [{ role: "Agent immobilier", name: demo.agent, login: demo.email }];
  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">{demo.agent} · {demo.name}</h3>
            <p className="text-sm text-muted">{demo.counts.biens} biens, {demo.counts.locataires} locataires, {demo.counts.baux} baux, {demo.counts.etatsDesLieux} état des lieux signé{demo.team?.length ? `, équipe de ${demo.team.length} : ${demo.team.join(", ")}` : ""}</p>
          </div>
          <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (demo.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>{demo.active ? "Connexion ouverte" : "Connexion coupée"}</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-muted"><tr><th className="py-1 pr-4">Qui</th><th className="py-1 pr-4">Personne</th><th className="py-1">E-mail de connexion</th></tr></thead>
            <tbody>
              {logins.map((l) => (
                <tr key={l.login} className="border-t border-slate-100"><td className="py-1.5 pr-4 text-slate-700">{l.role}</td><td className="py-1.5 pr-4 text-ink">{l.name}</td><td className="py-1.5 font-medium text-ink">{l.login}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">Mot de passe</dt><dd className="text-ink">{agence ? "le même pour les trois, choisi ici par l’équipe" : "celui choisi ici par l’équipe"}</dd>
          <dt className="text-muted">Où l’ouvrir</dt><dd className="text-ink">application Moboo Pro, ou <a href="https://app.pro.moboo.ci" target="_blank" rel="noreferrer" className="font-semibold text-brand-800 hover:underline">app.pro.moboo.ci</a></dd>
          <dt className="text-muted">Dernière remise à neuf</dt><dd className="text-ink">{when(demo.refreshedAt)}</dd>
          <dt className="text-muted">Dernière connexion</dt><dd className="text-ink">{when(demo.lastLoginAt)}</dd>
        </dl>
      </section>
      {agence ? (
        <section className={`${card} space-y-2`}>
          <h3 className="font-semibold text-ink">Une seule histoire, trois écrans</h3>
          <p className="text-sm text-slate-700">Aminata Diabaté a confié à l’agence deux logements de la Riviera Palmeraie. Fatou Koné loue le 3 pièces. Un loyer encaissé par l’agence apparaît aussitôt chez la locataire (« payé ») et chez la propriétaire (« encaissé »). Le loyer de ce mois est en attente : encaissez-le devant le client, puis ouvrez les deux autres comptes.</p>
        </section>
      ) : null}
      <section className={`${card} space-y-2`}>
        <h3 className="font-semibold text-ink">L’état des lieux d’exemple</h3>
        <p className="text-sm text-slate-700">Entrée d’une locataire dans un 3 pièces de la Riviera Palmeraie : 7 pièces, photos, compteurs CIE et SODECI, 7 clés remises, signatures. Son code QR affiche « Document authentique ».</p>
        <a href={demo.edlPdfUrl} target="_blank" rel="noreferrer" className="inline-block rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Télécharger le PDF</a>
      </section>
      <section className={`${card} space-y-3`}>
        <h3 className="font-semibold text-ink">Avant un rendez-vous</h3>
        <p className="text-sm text-slate-700">La remise à neuf efface ce qui a été saisi pendant les présentations et recale les loyers, les rendez-vous et les échéances sur aujourd’hui. Elle se fait aussi toute seule chaque nuit.</p>
        <RefreshForm profile={profile} />
      </section>
      <section className={`${card} space-y-3`}>
        <h3 className="font-semibold text-ink">Connexion</h3>
        <p className="text-sm text-slate-700">{demo.active ? `Coupez la connexion si le mot de passe a circulé${agence ? " (les trois comptes sont coupés ensemble)" : ""}. Vous pourrez la rétablir ici.` : "Personne ne peut ouvrir ce compte pour le moment."}</p>
        <ActiveForm active={demo.active} profile={profile} />
      </section>
    </>
  );
}

/** Back-office → Utilisateurs → Comptes démo Moboo Pro : un agent indépendant, et une agence avec sa propriétaire et sa locataire. */
export default async function DemoProPage() {
  const [agent, agence] = await Promise.all([getDemo("agent"), getDemo("agence")]);
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Comptes démo Moboo Pro</h1>
        <p className="text-sm text-muted">Des comptes déjà remplis, à ouvrir devant une agence ou un agent, dans l’application ou sur app.pro.moboo.ci. Les personnes, les numéros et les montants sont inventés.</p>
      </div>

      <h2 className="pt-2 font-display text-lg font-bold text-ink">1. Agent immobilier indépendant</h2>
      <DemoBlock demo={agent} profile="agent" />

      <h2 className="pt-4 font-display text-lg font-bold text-ink">2. Agence, avec sa propriétaire et sa locataire</h2>
      <DemoBlock demo={agence} profile="agence" />

      <section className={`${card} text-sm text-slate-700`}>
        <h2 className="font-semibold text-ink">Ce que ces comptes font et ne font pas</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Biens, locataires, baux, loyers, relances, mandats, contrats, rendez-vous, prospects, équipe, syndic, lotissement, encaissements : tout est rempli et se manipule.</li>
          <li>Aucun SMS, WhatsApp ou e-mail n’est envoyé par Moboo.</li>
          <li>Paiement en ligne, changement de mot de passe, de forfait ou transfert du compte : refusés, avec un message clair.</li>
          <li>Les biens n’apparaissent jamais sur Moboo.ci, et leurs montants ne comptent pas dans vos chiffres.</li>
        </ul>
      </section>
    </div>
  );
}
