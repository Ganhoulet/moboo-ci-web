import { getHostPayouts, type HostPayout } from "../data";
import { dateTime, fcfa } from "../ui";
import { PayoutActions } from "./client";

export const dynamic = "force-dynamic";

const METHOD: Record<string, string> = { WAVE: "Wave", ORANGE_MONEY: "Orange Money", MTN_MOMO: "MTN MoMo", MOOV_MONEY: "Moov Money" };

const GROUPS: { status: HostPayout["payoutStatus"]; title: string; hint: string; cls: string }[] = [
  { status: "PROCESSING", title: "En cours d’envoi", hint: "L’hôte a demandé son retrait. Si la ligne reste ici plus de quelques minutes, le prestataire n’a pas confirmé l’envoi.", cls: "bg-sky-100 text-sky-800" },
  { status: "REVIEW", title: "À vérifier", hint: "Le prestataire a refusé ou annulé l’envoi. Vérifiez la cause, puis versez de nouveau.", cls: "bg-red-100 text-red-800" },
  { status: "PENDING", title: "Pas encore retiré", hint: "Argent gardé pour l’hôte, qu’il n’a pas encore retiré. Tout n’est pas forcément déjà retirable : le délai de garde s’applique.", cls: "bg-slate-100 text-slate-700" },
];

/** Ce que le prestataire dit du versement, en clair. */
function providerLine(p: HostPayout["provider"]): { text: string; tone: string } {
  if (!p) return { text: "Aucun envoi enregistré chez le prestataire.", tone: "text-muted" };
  if (p.jeko === "success" || p.status === "SUCCESS") return { text: "Jèko indique que l’argent est parti.", tone: "text-emerald-700" };
  if (p.jeko === "pending") return { text: "Jèko a le versement, il est encore en route.", tone: "text-sky-800" };
  if (p.jeko === "error" || p.status === "FAILED") return { text: "Jèko a refusé ce versement : rien n’est parti.", tone: "text-red-700" };
  if (!p.acknowledgedByJeko) return { text: "Jèko n’a jamais confirmé avoir reçu l’ordre : très probablement rien n’est parti. Vérifiez dans l’espace Jèko.", tone: "text-amber-800" };
  return { text: "État illisible chez Jèko pour le moment.", tone: "text-amber-800" };
}

/** Finances → Retraits des hôtes : suivre et débloquer les retraits de Moboo Resi. */
export default async function HostPayouts() {
  const items = await getHostPayouts();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Retraits des hôtes</h1>
        <p className="text-sm text-muted">Argent des réservations payées en ligne, à verser aux hôtes de Moboo Resi. Chaque geste est inscrit dans l’historique.</p>
      </div>

      {items === null ? <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">Liste indisponible pour le moment.</p> : null}

      {items ? GROUPS.map((g) => {
        const rows = items.filter((r) => r.payoutStatus === g.status);
        return (
          <section key={g.status} className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
            <div className="border-b border-slate-100 p-4">
              <p className="flex items-center gap-2 font-bold text-ink">
                <span className={"rounded-full px-2 py-0.5 text-xs " + g.cls}>{rows.length}</span>{g.title}
                <span className="ml-auto text-sm">{fcfa(rows.reduce((s, r) => s + r.amount, 0))}</span>
              </p>
              <p className="mt-1 text-xs text-muted">{g.hint}</p>
            </div>
            {rows.length ? rows.map((r) => {
              const pl = providerLine(r.provider);
              const hostLabel = r.host ? `${r.host.name} (${METHOD[r.host.method ?? ""] ?? r.host.method ?? "moyen inconnu"} ${r.host.number ?? "sans numéro"})` : "l’hôte";
              return (
                <div key={r.depositId} className="grid gap-3 border-b border-slate-100 p-4 last:border-0 lg:grid-cols-[1fr_auto]">
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-ink">{fcfa(r.amount)} <span className="font-normal text-muted">pour</span> {r.host?.name ?? "hôte inconnu"}</p>
                    <p className="text-xs text-muted">
                      {r.host?.number ? `${METHOD[r.host.method ?? ""] ?? r.host.method ?? ""} ${r.host.number}${r.host.payoutName ? ` · ${r.host.payoutName}` : ""}` : "Numéro de paiement manquant"}
                    </p>
                    <p className="text-xs text-muted">Client {r.guestName ?? "—"}{r.logement ? ` · ${r.logement}` : ""} · réf. {r.reference} · {r.arrivalConfirmed ? "arrivée confirmée" : "arrivée non confirmée"}</p>
                    <p className="text-xs text-muted">Dans cet état depuis le {dateTime(r.since)}</p>
                    {g.status !== "PENDING" ? (
                      <div className="mt-2 rounded-md bg-slate-50 p-2 text-xs ring-1 ring-slate-200">
                        <p className={"font-semibold " + pl.tone}>{pl.text}</p>
                        {r.provider?.reason ? <p className="mt-0.5 text-muted">Raison notée à l’envoi : {r.provider.reason}</p> : null}
                        {r.provider ? <p className="mt-0.5 text-muted">Ordre envoyé le {dateTime(r.provider.createdAt)}</p> : null}
                      </div>
                    ) : null}
                  </div>
                  <PayoutActions id={r.depositId} status={r.payoutStatus} amount={fcfa(r.amount)} host={hostLabel} />
                </div>
              );
            }) : <p className="p-4 text-sm text-muted">Aucun.</p>}
          </section>
        );
      }) : null}

      <div className="rounded-lg bg-white p-4 text-xs text-muted shadow-sm ring-1 ring-slate-200">
        <p className="font-semibold text-ink">Les trois gestes</p>
        <p className="mt-1"><b>Débloquer</b> : le retrait est resté « en cours » alors que rien n’est parti. Le montant redevient disponible. Refusé si le prestataire dit que l’argent est parti ou encore en route.</p>
        <p className="mt-1"><b>Verser maintenant</b> : l’équipe envoie l’argent à la place de l’hôte, vers son numéro de paiement.</p>
        <p className="mt-1"><b>Marquer payé à la main</b> : vous avez déjà envoyé l’argent vous-même. Le montant ne sera plus jamais versé.</p>
      </div>
    </div>
  );
}
