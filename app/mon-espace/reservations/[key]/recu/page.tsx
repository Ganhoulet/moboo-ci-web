import Link from "next/link";
import { notFound } from "next/navigation";
import { getMyReceipt } from "../../actions";
import { DUREE_LABEL } from "@/lib/espace-durees";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Abidjan" });
const jourHeure = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

/** Reçu de paiement d'un espace réservé en ligne (imprimable / PDF). */
export default async function Recu({ params }: { params: { key: string } }) {
  const key = decodeURIComponent(params.key);
  const r = await getMyReceipt(key);
  if (!r) notFound();
  const direct = r.mode === "DIRECT";
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/mon-espace/reservations/${encodeURIComponent(key)}`} className="text-sm font-semibold text-brand-800 hover:underline">← Retour à la réservation</Link>
        <PrintButton />
      </div>

      <article className="space-y-5 rounded-2xl bg-white p-6 shadow-card print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xl font-extrabold text-ink">Moboo.ci</p>
            <p className="text-sm text-muted">Reçu de paiement — réservation d’espace</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-bold text-ink">Réservation {r.reference}</p>
            <p className="text-muted">Émis le {jour(r.emisLe)}</p>
          </div>
        </header>

        <section className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase text-muted">Client</p>
            <p className="font-semibold text-ink">{r.client.nom || "—"}</p>
            {r.client.telephone ? <p className="text-slate-600">{r.client.telephone}</p> : null}
            {r.client.email ? <p className="text-slate-600">{r.client.email}</p> : null}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-muted">Espace</p>
            <p className="font-semibold text-ink">{r.salle.nom}</p>
            {r.salle.lieu ? <p className="text-slate-600">{r.salle.lieu}</p> : null}
            <p className="text-slate-600">
              {r.evenement.nom || r.evenement.type} · {jourHeure(r.evenement.debut)}
              {r.evenement.creneau ? ` (${DUREE_LABEL[r.evenement.creneau] ?? r.evenement.creneau})` : ""} · {r.evenement.postes ? `${r.evenement.postes} poste${r.evenement.postes > 1 ? "s" : ""}` : `${r.evenement.invites} personnes`}
            </p>
          </div>
        </section>

        <section>
          <p className="mb-2 text-xs font-semibold uppercase text-muted">Paiements reçus par Moboo</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-muted">
                <th className="py-1.5 font-semibold">Date</th><th className="font-semibold">Objet</th><th className="font-semibold">N°</th><th className="text-right font-semibold">Montant</th>
              </tr>
            </thead>
            <tbody>
              {r.paiements.map((p) => (
                <tr key={p.numero} className="border-b border-slate-100 align-top">
                  <td className="py-2">{jour(p.date)}</td>
                  <td>{p.libelle} · {p.moyen}{p.frais ? <span className="block text-xs text-muted">dont frais de service {fcfa(p.frais)}</span> : null}</td>
                  <td className="text-xs text-muted">{p.numero}</td>
                  <td className="text-right font-semibold">{fcfa(p.total)}{p.rembourse ? <span className="block text-xs font-normal text-red-700">remboursé : {fcfa(p.rembourse)}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <dl className="grid gap-2 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between"><dt>Prix total de la location</dt><dd className="font-semibold">{fcfa(r.prixTotal)}</dd></div>
          <div className="flex justify-between"><dt>Payé en ligne à Moboo</dt><dd className="font-semibold">{fcfa(r.encaisseParMoboo)}</dd></div>
          {r.rembourse ? <div className="flex justify-between text-red-700"><dt>Remboursé</dt><dd className="font-semibold">{fcfa(r.rembourse)}</dd></div> : null}
          {direct && r.reste ? (
            <div className="flex justify-between">
              <dt>Reste payé directement au propriétaire</dt>
              <dd className="text-right font-semibold">
                {r.reste.recuAt || r.reste.payeAt ? fcfa(r.reste.recuMontant ?? r.reste.payeMontant ?? r.reste.montant) : `${fcfa(r.reste.montant)} (à payer)`}
              </dd>
            </div>
          ) : null}
          {!direct && r.resteAPayerEnLigne > 0 ? <div className="flex justify-between"><dt>Solde restant à payer en ligne</dt><dd className="font-semibold">{fcfa(r.resteAPayerEnLigne)}</dd></div> : null}
        </dl>

        {direct && r.reste && (r.reste.payeAt || r.reste.recuAt) ? (
          <p className="text-xs text-slate-600">
            Reste : {r.reste.payeAt ? `déclaré payé par le client le ${jour(r.reste.payeAt)}` : "pas encore déclaré par le client"}
            {" ; "}{r.reste.recuAt ? `reçu confirmé par le propriétaire le ${jour(r.reste.recuAt)}` : "réception pas encore confirmée par le propriétaire"}.
          </p>
        ) : null}

        <footer className="border-t border-slate-200 pt-3 text-xs text-muted">
          Les paiements en ligne sont reçus par Moboo et gardés jusqu’après l’événement, puis reversés au propriétaire.
          {direct ? " Le reste, payé en main propre au propriétaire, n’est pas encaissé par Moboo : il figure ici tel que confirmé par le client et le propriétaire." : ""}
          {" "}La caution éventuelle se règle sur place avec le propriétaire.
        </footer>
      </article>
    </div>
  );
}
