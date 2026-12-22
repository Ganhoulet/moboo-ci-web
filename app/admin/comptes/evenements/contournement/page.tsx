import Link from "next/link";
import { authedFetch } from "@/lib/server-api";
import { ReprendreCommission } from "@/components/backoffice/reprendre-commission";
import { fcfa } from "@/lib/am";

export const dynamic = "force-dynamic";

interface Ligne {
  userId: string; nom: string; telephone: string | null; score: number;
  absences: number; contestees: number; annuleesClient: number; annuleesHote: number; annuleesApresVisite: number; visitesSansSuite: number;
  dossiers: { id: string; reference: string; par: string; date: string; conteste: boolean; apresVisite: boolean; espace: string; client: string; montant: number }[];
}
const PAR: Record<string, string> = { CLIENT: "Annulée par le client", HOTE: "Annulée par le propriétaire", ABSENT: "Client absent, selon le propriétaire" };
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Abidjan" });

/** Signes d'arrangement hors Moboo, par propriétaire. Un signe n'est pas une preuve : l'équipe vérifie. */
export default async function ContournementPage() {
  const r = await authedFetch("/site/admin/event-online/contournement", { method: "GET" });
  if (!r.ok) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Page indisponible.</p>;
  const { proprietaires: items = [], portefeuille: p } = r.data as { proprietaires: Ligne[]; portefeuille: { recharges: number; bloquees: number; prelevees: number; detenu: number } | null };
  return (
    <div className="max-w-4xl space-y-4">
      <Link href="/admin/comptes/evenements" className="text-sm font-semibold text-brand-800 hover:underline">← Événements en cours</Link>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Contournement</h1>
        <p className="text-sm text-muted">Propriétaires à surveiller sur 90 jours, les plus inquiétants en premier. Ce sont des signes, pas des preuves : appelez avant de décider.</p>
      </div>
      {p ? (
        <dl className="grid gap-3 sm:grid-cols-3">
          {[["Commissions gagnées", p.prelevees], ["Mises de côté", p.bloquees], ["Argent des propriétaires chez Moboo", p.detenu]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-white p-3 ring-1 ring-slate-200"><dt className="text-xs text-muted">{l}</dt><dd className="font-display text-xl font-extrabold text-ink">{fcfa(Number(v))}</dd></div>
          ))}
        </dl>
      ) : null}
      {items.map((x) => (
        <article key={x.userId} className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
          <p className="font-bold text-ink">{x.nom}{x.telephone ? <> · <a href={`tel:${x.telephone}`} className="text-brand-800">{x.telephone}</a></> : null}</p>
          <ul className="flex flex-wrap gap-2 text-xs font-semibold">
            {([
              [x.contestees, "absences contestées", true], [x.annuleesApresVisite, "annulées après une visite", true], [x.absences, "clients absents", false],
              [x.annuleesHote, "annulées par le propriétaire", false], [x.annuleesClient, "annulées par le client", false], [x.visitesSansSuite, "visites sans réservation", false],
            ] as [number, string, boolean][]).filter(([n]) => n > 0).map(([n, l, grave]) => (
              <li key={l} className={"rounded-full px-3 py-1 " + (grave ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700")}>{n} {l}</li>
            ))}
          </ul>
          {x.dossiers.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {x.dossiers.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="text-ink">{jour(d.date)} · {d.espace} · {d.client} · {fcfa(d.montant)}
                    <span className="block text-xs text-muted">{PAR[d.par] ?? d.par}{d.apresVisite ? " · après une visite" : ""}{d.conteste ? " · le client dit être venu" : ""} · {d.reference}</span>
                  </span>
                  {d.conteste ? <ReprendreCommission id={d.id} /> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
      {!items.length ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-muted">Rien à signaler.</p> : null}
    </div>
  );
}
