import type { HistoryActor } from "@/app/admin/reservations/stay-actions";

const TONE: Record<HistoryActor, string> = {
  client: "bg-sky-100 text-sky-800",
  hote: "bg-amber-100 text-amber-900",
  equipe: "bg-violet-100 text-violet-800",
  systeme: "bg-slate-200 text-slate-700",
};

/** Qui a fait l'action : client, hôte, équipe Moboo (avec le nom) ou automatique. */
export function ActorPill({ actor, label }: { actor: HistoryActor; label: string }) {
  return <span className={"rounded-full px-2 py-0.5 text-[11px] font-semibold " + (TONE[actor] ?? TONE.systeme)}>{label}</span>;
}

const TYPE_TONE: Record<string, string> = {
  refused: "text-rose-700", expired: "text-rose-700", cancelled: "text-rose-700", no_show: "text-rose-700",
  paid: "text-emerald-700", arrival: "text-emerald-700", payout: "text-emerald-700", accepted: "text-emerald-700",
  dispute: "text-violet-800", refunded: "text-amber-800",
};
export const typeTone = (type: string) => TYPE_TONE[type] ?? "text-ink";
