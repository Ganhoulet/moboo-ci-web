import { ActiveForm, CreateForm, RefreshForm } from "./forms";
import { getDemo } from "./actions";

export const dynamic = "force-dynamic";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Abidjan" }) : "jamais");
const card = "rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200";

/** Back-office → Utilisateurs → Compte démo Moboo Resi : à ouvrir devant un client. */
export default async function DemoResiPage() {
  const demo = await getDemo();
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Compte démo Moboo Resi</h1>
        <p className="text-sm text-muted">Un compte déjà rempli, à ouvrir dans l’application devant un client. L’hôte, les clients, les numéros et les montants sont inventés.</p>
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
                <h2 className="font-semibold text-ink">{demo.name} · {demo.host}</h2>
                <p className="text-sm text-muted">{demo.apartments} logements, {demo.bookings} réservations</p>
              </div>
              <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (demo.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>{demo.active ? "Connexion ouverte" : "Connexion coupée"}</span>
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="text-muted">E-mail de connexion</dt><dd className="font-medium text-ink">{demo.email}</dd>
              <dt className="text-muted">Mot de passe</dt><dd className="text-ink">celui choisi ici par l’équipe</dd>
              <dt className="text-muted">Dernière remise à neuf</dt><dd className="text-ink">{when(demo.refreshedAt)}</dd>
              <dt className="text-muted">Dernière connexion</dt><dd className="text-ink">{when(demo.lastLoginAt)}</dd>
            </dl>
          </section>
          {demo.logins && demo.logins.length > 0 && (
            <section className={`${card} space-y-3`}>
              <h2 className="font-semibold text-ink">Une connexion par rôle</h2>
              <p className="text-sm text-slate-700">Même mot de passe pour tous. Chacun ne voit que ce que son rôle permet : le gérant gère les réservations et l’équipe, le comptable les dépenses et les rapports, le personnel seulement ses tâches (onglet « Personnel » de l’écran de connexion, avec le numéro).</p>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted"><th className="py-1 font-normal">Rôle</th><th className="py-1 font-normal">Personne</th><th className="py-1 font-normal">Identifiant</th></tr></thead>
                <tbody>
                  {demo.logins.map((l) => (
                    <tr key={l.login} className="border-t border-slate-100">
                      <td className="py-1.5 text-ink">{l.role}</td>
                      <td className="py-1.5 text-slate-700">{l.name}</td>
                      <td className="py-1.5 font-medium text-ink">{l.login}{l.how === "phone" ? " (téléphone)" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <section className={`${card} space-y-3`}>
            <h2 className="font-semibold text-ink">Avant un rendez-vous</h2>
            <p className="text-sm text-slate-700">La remise à neuf efface ce qui a été saisi pendant les présentations et recale les arrivées, les départs et les chiffres sur aujourd’hui. Elle se fait aussi toute seule chaque nuit.</p>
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
          <li>Réserver, accueillir un client, saisir une charge, lire les rapports, partager un lien : tout fonctionne.</li>
          <li>Le retrait du solde se montre à l’écran, mais aucun argent ne part.</li>
          <li>Aucun SMS, WhatsApp ou e-mail n’est envoyé par Moboo.</li>
          <li>Paiement en ligne, changement de mot de passe, de forfait ou de numéro de versement : refusés, avec un message clair.</li>
          <li>Les résidences n’apparaissent jamais sur Moboo.ci, et leurs montants ne comptent pas dans vos finances.</li>
        </ul>
      </section>
    </div>
  );
}
