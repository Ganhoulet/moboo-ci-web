import Link from "next/link";
import { getAppCollaborations, type AppCollab } from "../actions";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  pending: "En attente", accepted: "Acceptée", rejected: "Refusée", stopped: "Arrêtée", expired: "Terminée",
};
const TONE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800", accepted: "bg-emerald-50 text-emerald-800", rejected: "bg-slate-100 text-slate-600",
  stopped: "bg-slate-100 text-slate-600", expired: "bg-slate-100 text-slate-600",
};
const day = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { dateStyle: "medium" }) : "—");

function Person({ label, p }: { label: string; p: AppCollab["owner"] }) {
  if (!p) return <p className="text-xs text-muted">{label} : pas encore choisi</p>;
  return (
    <p className="text-xs text-slate-600">
      {label} : <Link href={`/admin/utilisateurs/${p.id}`} className="font-semibold text-ink hover:underline">{p.name}</Link>
      {p.phone ? <span> · {p.phone}</span> : null}
    </p>
  );
}

export default async function Collaborations({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const status = searchParams.status ?? "";
  const data = await getAppCollaborations({ status, page: searchParams.page });
  const counts = data?.counts ?? {};
  const all = Object.values(counts).reduce((s, n) => s + n, 0);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Collaborations entre agents</h1>
        <p className="text-sm text-muted">
          Propositions faites depuis l’onglet « Collab » du QR d’une annonce dans l’application : partage de la commission, durée, et suivi des vues et contacts apportés par le confrère.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[["", "Toutes"], ...Object.entries(STATUS)].map(([k, l]) => (
          <Link key={k} href={k ? `/admin/application/collaborations?status=${k}` : "/admin/application/collaborations"}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + (status === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
            {l} <span className="opacity-70">({k ? counts[k] ?? 0 : all})</span>
          </Link>
        ))}
      </div>
      <div className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        {data === null ? (
          <p className="px-4 py-6 text-sm text-muted">Liste indisponible pour le moment.</p>
        ) : data.items.length ? (
          <ul className="divide-y divide-slate-100">
            {data.items.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs text-muted">Proposée le {day(c.createdAt)}{c.endsAt ? ` · jusqu’au ${day(c.endsAt)}` : ""}</p>
                  <p className="font-semibold text-ink">{c.listing.title}</p>
                  <Person label="Agent du bien" p={c.owner} />
                  <Person label="Confrère" p={c.partner} />
                  <p className="text-xs text-slate-600">
                    Commission : {c.commissionOwnerPct} % / {100 - c.commissionOwnerPct} % · {c.durationDays} jours · {c.views} vue{c.views > 1 ? "s" : ""} · {c.contacts} contact{c.contacts > 1 ? "s" : ""}
                  </p>
                </div>
                <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (TONE[c.status] ?? "bg-slate-100 text-slate-600")}>{STATUS[c.status] ?? c.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-sm text-muted">Aucune collaboration pour l’instant.</p>
        )}
      </div>
    </div>
  );
}
