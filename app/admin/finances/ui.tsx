import Link from "next/link";
import { fcfa } from "@/lib/community";
import type { FinanceRow, Statut } from "./data";

export { fcfa };

/** Date et heure à Abidjan (GMT), format court français. */
export const dateTime = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Abidjan", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "—";
export const dateOnly = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Abidjan", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso)) : "—";

export const STATUT: Record<Statut, { label: string; cls: string }> = {
  paye: { label: "Payé", cls: "bg-emerald-100 text-emerald-800" },
  en_attente: { label: "En attente", cls: "bg-amber-100 text-amber-800" },
  echoue: { label: "Échoué", cls: "bg-red-100 text-red-800" },
  annule: { label: "Annulé", cls: "bg-slate-100 text-slate-600" },
  rembourse: { label: "Remboursé", cls: "bg-sky-100 text-sky-800" },
};

export function StatusBadge({ statut }: { statut: Statut }) {
  const s = STATUT[statut] ?? STATUT.en_attente;
  return <span className={"whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold " + s.cls}>{s.label}</span>;
}

/** Montant signé : vert pour une entrée, rouge pour une sortie. */
export function Amount({ row }: { row: Pick<FinanceRow, "sens" | "montant"> }) {
  return <span className={"whitespace-nowrap font-semibold " + (row.sens === "entree" ? "text-emerald-700" : "text-red-700")}>{row.sens === "entree" ? "+" : "−"} {fcfa(row.montant)}</span>;
}

/** Mois en cours, mois précédent, année ; ou dates libres. */
export function periodPresets() {
  const now = new Date();
  const y = now.getUTCFullYear(), m = now.getUTCMonth();
  const d = (yy: number, mm: number, dd: number) => new Date(Date.UTC(yy, mm, dd)).toISOString().slice(0, 10);
  return [
    { label: "Ce mois-ci", from: d(y, m, 1), to: d(y, m + 1, 0) },
    { label: "Mois dernier", from: d(y, m - 1, 1), to: d(y, m, 0) },
    { label: "3 derniers mois", from: d(y, m - 2, 1), to: d(y, m + 1, 0) },
    { label: `Année ${y}`, from: d(y, 0, 1), to: d(y, 11, 31) },
  ];
}

export function PeriodBar({ base, from, to, extra = {} }: { base: string; from: string; to: string; extra?: Record<string, string | undefined> }) {
  const presets = periodPresets();
  const href = (f: string, t: string) => {
    const qs = new URLSearchParams(Object.entries({ ...extra, from: f, to: t }).filter(([, v]) => v) as [string, string][]).toString();
    return `${base}?${qs}`;
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {presets.map((p) => (
        <Link key={p.label} href={href(p.from, p.to)}
          className={"rounded-full px-3.5 py-1.5 font-semibold " + (p.from === from && p.to === to ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>
          {p.label}
        </Link>
      ))}
      <form action={base} className="ml-auto flex flex-wrap items-center gap-2">
        {Object.entries(extra).filter(([, v]) => v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <label className="flex items-center gap-1.5 text-muted">Du <input type="date" name="from" defaultValue={from} className="input w-auto py-1 text-sm" /></label>
        <label className="flex items-center gap-1.5 text-muted">au <input type="date" name="to" defaultValue={to} className="input w-auto py-1 text-sm" /></label>
        <button className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300">Afficher</button>
      </form>
    </div>
  );
}

export function Kpi({ label, value, hint, tone = "ink" }: { label: string; value: string; hint?: string; tone?: "ink" | "green" | "red" | "amber" }) {
  const c = { ink: "text-ink", green: "text-emerald-700", red: "text-red-700", amber: "text-amber-700" }[tone];
  return (
    <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={"mt-1 text-2xl font-extrabold " + c}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Lien vers la fiche d'un paiement. */
export const entryHref = (r: Pick<FinanceRow, "source" | "id">) => `/admin/finances/paiement/${encodeURIComponent(r.source)}/${encodeURIComponent(r.id)}`;

/** Période affichée : AAAA-MM-JJ depuis l'ISO renvoyé par l'API. */
export const day = (iso: string) => iso.slice(0, 10);
