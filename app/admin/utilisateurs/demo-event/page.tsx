import { ActiveForm, CreateForm, RefreshForm } from "./forms";
import { getDemo } from "./actions";

export const dynamic = "force-dynamic";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }) : "jamais");
const card = "rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200";
const plural = (n: number, mot: string) => `${n.toLocaleString("fr-FR")} ${mot}${n > 1 ? "s" : ""}`;

/** Back-office → Utilisateurs → Comptes démo Moboo Event : un établissement fictif par métier, avec la connexion normale de l'application. */
export default async function DemoEventPage() {
  const demo = await getDemo();
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Comptes démo Moboo Event</h1>
        <p className="text-sm text-muted">Cinq établissements déjà remplis, un par métier, à ouvrir devant un client sur téléphone, ordinateur ou navigateur. Les personnes, les numéros et les montants sont inventés.</p>
      </div>

      {!demo ? (
        <p className={`${card} text-sm text-muted`}>L’état des comptes n’a pas pu être chargé. Il faut la permission de gérer les utilisateurs ; sinon, réessayez dans un instant.</p>
      ) : !demo.exists ? (
        <section className={`${card} space-y-4`}>
          <p className="text-sm text-slate-700">Les comptes n’existent pas encore. Choisissez <strong>un seul</strong> mot de passe : il servira aux cinq comptes.</p>
          <CreateForm />
        </section>
      ) : (
        <>
          <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">Les cinq métiers</h2>
                <p className="text-sm text-muted">Dernière remise à neuf : {when(demo.refreshedAt)}</p>
              </div>
              <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (demo.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>{demo.active ? "Connexion ouverte" : "Connexion coupée"}</span>
            </div>
            <ul className="mt-4 divide-y divide-slate-100">
              {demo.profils.map((p) => (
                <li key={p.cle} className="py-3 text-sm">
                  <p className="font-semibold text-ink">{p.libelle} : {p.nom}</p>
                  <p className="text-slate-700">{[p.counts.ventes ? plural(p.counts.ventes, "vente") : "", plural(p.counts.reservations, "réservation"), plural(p.counts.commandes, "commande")].filter(Boolean).join(", ")}</p>
                  <p className="mt-1 text-ink">Propriétaire, {p.gerant} : <strong className="select-all">{p.email}</strong></p>
                  <p className="text-muted">Dernière connexion : {when(p.lastLoginAt)}</p>
                  <details className="mt-1">
                    <summary className="cursor-pointer font-semibold text-brand-800">Se connecter comme un employé</summary>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="text-xs uppercase text-muted"><tr><th className="py-1 pr-4">Rôle</th><th className="py-1 pr-4">Personne</th><th className="py-1 pr-4">Code d’équipe</th><th className="py-1">Téléphone</th></tr></thead>
                        <tbody>
                          {p.equipe.map((m) => (
                            <tr key={m.code} className="border-t border-slate-100"><td className="py-1.5 pr-4 text-slate-700">{m.role}</td><td className="py-1.5 pr-4 text-ink">{m.nom}</td><td className="select-all py-1.5 pr-4 font-medium text-ink">{m.code}</td><td className="select-all whitespace-nowrap py-1.5 text-ink">{m.telephone}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
          <section className={`${card} space-y-2`}>
            <h2 className="font-semibold text-ink">Comment l’ouvrir</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              <li>Ouvrez Moboo Event sur téléphone ou ordinateur, ou <a href="https://app.event.moboo.ci" target="_blank" rel="noreferrer" className="font-semibold text-brand-800 hover:underline">app.event.moboo.ci</a>.</li>
              <li>Connectez-vous avec l’e-mail du métier à présenter et le mot de passe choisi ici, comme n’importe quel client.</li>
              <li>Pour montrer l’écran d’un employé, touchez « J’ai un code d’équipe » et saisissez son code et son téléphone.</li>
              <li>Le code de caisse est 1234.</li>
            </ol>
          </section>
          <section className={`${card} space-y-3`}>
            <h2 className="font-semibold text-ink">Avant un rendez-vous</h2>
            <p className="text-sm text-slate-700">La remise à neuf efface ce qui a été saisi pendant les présentations et recale les ventes, les commandes et les événements sur aujourd’hui. Elle se fait aussi toute seule chaque nuit.</p>
            <RefreshForm />
          </section>
          <section className={`${card} space-y-3`}>
            <h2 className="font-semibold text-ink">Connexion</h2>
            <p className="text-sm text-slate-700">{demo.active ? "Coupez la connexion des cinq comptes si le mot de passe a circulé. Changer le mot de passe renouvelle aussi les codes d’équipe. Vous pourrez la rétablir ici." : "Personne ne peut ouvrir ces comptes pour le moment."}</p>
            <ActiveForm active={demo.active} />
          </section>
        </>
      )}

      <section className={`${card} text-sm text-slate-700`}>
        <h2 className="font-semibold text-ink">Ce que ces comptes font et ne font pas</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Tout ce que le métier utilise est rempli et se manipule : caisse, stock, menu, commandes, réservations, billetterie, équipe, finances.</li>
          <li>Aucun SMS, WhatsApp ou e-mail n’est envoyé par Moboo.</li>
          <li>Retrait d’argent, paiement en ligne, changement de mot de passe ou de forfait : refusés, avec un message clair.</li>
          <li>Les annonces n’apparaissent jamais sur Moboo.ci, et les montants ne comptent pas dans vos chiffres.</li>
        </ul>
      </section>
    </div>
  );
}
