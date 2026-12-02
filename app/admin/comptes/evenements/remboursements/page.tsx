import Link from "next/link";
import { authedFetch } from "@/lib/server-api";
import { RefundActions } from "@/components/backoffice/refund-actions";
import { fcfa } from "@/lib/am";

export const dynamic = "force-dynamic";

interface Refund {
  depositId: string; reference: string; salle: string | null; client: string; telephone: string; montant: number; motif: string;
  statut: string; note: string | null; ref: string | null; rembourseLe: string | null; depuis: string;
}

const STATUT: Record<string, [string, string]> = {
  A_TRAITER: ["Va partir", "bg-sky-100 text-sky-900"],
  EN_COURS: ["Versement en cours", "bg-sky-100 text-sky-900"],
  REMBOURSE: ["Remboursé", "bg-emerald-100 text-emerald-900"],
  ECHEC: ["Échec du versement", "bg-red-100 text-red-800"],
  MANUEL: ["À faire à la main", "bg-amber-100 text-amber-900"],
  A_VERIFIER: ["À vérifier (ancien dossier)", "bg-amber-100 text-amber-900"],
};
const jour = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });

/** Remboursements des clients d'espaces réservés en ligne : automatiques, en échec, à faire à la main. */
export default async function RefundsPage({ searchParams }: { searchParams: { filter?: string } }) {
  const todo = searchParams.filter !== "all";
  const r = await authedFetch(`/site/admin/event-online/remboursements${todo ? "?filter=todo" : ""}`, { method: "GET" });
  if (!r.ok) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Remboursements indisponibles.</p>;
  const items = (r.data as Refund[]) ?? [];
  return (
    <div className="max-w-4xl space-y-4">
      <Link href="/admin/comptes/evenements" className="text-sm font-semibold text-brand-800 hover:underline">← Événements en cours</Link>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Remboursements des clients</h1>
        <p className="text-sm text-muted">
          Après une annulation, Moboo renvoie l’argent tout seul sur le mobile money du client, chez l’opérateur qui a servi au paiement.
          Ici : ce qui n’a pas pu partir (échec, moyen inconnu, réglage à la main) et l’historique.
        </p>
      </div>
      <div className="flex gap-2 text-sm">
        <Link href="?filter=todo" className={"rounded-full px-3 py-1 font-semibold " + (todo ? "bg-ink text-white" : "bg-white ring-1 ring-slate-300")}>À traiter</Link>
        <Link href="?filter=all" className={"rounded-full px-3 py-1 font-semibold " + (!todo ? "bg-ink text-white" : "bg-white ring-1 ring-slate-300")}>Tous</Link>
      </div>
      <div className="space-y-3">
        {items.map((x) => {
          const [label, cls] = STATUT[x.statut] ?? [x.statut, "bg-slate-100 text-slate-800"];
          return (
            <article key={x.depositId} className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-ink">{fcfa(x.montant)} à {x.client || "client"} · {x.telephone}</p>
                  <p className="text-sm text-muted">{x.motif} · {x.salle ?? "Salle"} · réservation {x.reference}</p>
                </div>
                <span className={"rounded-full px-3 py-1 text-xs font-bold " + cls}>{label}</span>
              </div>
              <p className="text-xs text-muted">
                {x.rembourseLe ? `Remboursé le ${jour(x.rembourseLe)}` : `Depuis le ${jour(x.depuis)}`}
                {x.note ? ` · ${x.note}` : ""}{x.ref ? ` · réf. ${x.ref}` : ""}
              </p>
              {["ECHEC", "MANUEL", "A_VERIFIER"].includes(x.statut) ? <RefundActions id={x.depositId} canRetry /> : null}
            </article>
          );
        })}
        {!items.length ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-muted">{todo ? "Rien à traiter : tous les remboursements sont partis." : "Aucun remboursement pour le moment."}</p> : null}
      </div>
    </div>
  );
}
