"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addAmbassadorAction, decideReferralAction, runAmbassadorsAction, saveAmbSettingsAction, updateAmbassadorAction,
  type AdminAmbassador, type AdminAmbSettings, type AdminReferral,
} from "@/app/admin/ambassadeurs/actions";
import { fcfa, inviteLink, STATUS_TONE } from "@/lib/ambassador";

type Data = {
  totals: { ambassadors: number; signups: number; active: number; review: number; credits: number };
  items: AdminAmbassador[]; settings: AdminAmbSettings; referrals: AdminReferral[];
  packages: { id: string; name: string; price: number; durationDays: number }[];
};

const FILTERS: [string, string][] = [["", "Tous"], ["review", "À vérifier"], ["pending", "En attente"], ["holding", "Actifs"], ["rewarded", "Récompensés"], ["rejected", "Refusés"], ["expired", "Expirés"]];
const date = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "2-digit" }) : "—");

export function AmbassadorsAdmin({ data, base }: { data: Data; base: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [s, setS] = useState<AdminAmbSettings>(data.settings);
  const [who, setWho] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState(data.totals.review ? "review" : "");
  const [ambFilter, setAmbFilter] = useState<string | null>(null);

  const act = (fn: () => Promise<{ ok: boolean; error?: string; data?: any }>, okText: string | ((d: any) => string)) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: typeof okText === "function" ? okText(r.data) : okText } : { ok: false, text: r.error ?? "Erreur." });
      if (r.ok) router.refresh();
    });

  const refs = useMemo(
    () => data.referrals.filter((r) => (!filter || r.status === filter) && (!ambFilter || r.ambassador?.id === ambFilter)),
    [data.referrals, filter, ambFilter],
  );
  const num = (k: keyof AdminAmbSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value) });
  const field = "input w-full";

  return (
    <div className="space-y-5">
      {msg ? <p className={"rounded-lg p-3 text-sm ring-1 " + (msg.ok ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-rose-50 text-rose-900 ring-rose-200")}>{msg.text}</p> : null}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card">
        <div>
          <p className="font-bold text-ink">Programme {data.settings.enabled ? <span className="text-emerald-700">allumé</span> : <span className="text-slate-500">éteint</span>}</p>
          <p className="text-xs text-muted">{data.settings.enabled ? "Les liens d’invitation fonctionnent, les récompenses partent toutes les heures." : "Éteint : les liens mènent à une page introuvable et rien n’est versé."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => act(() => runAmbassadorsAction(), (d) => `Vérification faite : ${d?.qualified ?? 0} actif(s), ${d?.review ?? 0} à vérifier, ${d?.rewarded ?? 0} récompensé(s).`)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-60">Vérifier maintenant</button>
          <button type="button" disabled={pending} onClick={() => act(() => saveAmbSettingsAction({ enabled: !data.settings.enabled }), data.settings.enabled ? "Programme éteint." : "Programme allumé.")}
            className={"rounded-xl px-3 py-2 text-sm font-bold text-white disabled:opacity-60 " + (data.settings.enabled ? "bg-slate-600 hover:bg-slate-700" : "bg-brand-700 hover:bg-brand-800")}>
            {data.settings.enabled ? "Éteindre" : "Allumer le programme"}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {([["Ambassadeurs", data.totals.ambassadors], ["Inscrits", data.totals.signups], ["Agents actifs", data.totals.active], ["À vérifier", data.totals.review], ["Crédits versés", fcfa(data.totals.credits)]] as [string, number | string][]).map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-white p-4 shadow-card"><p className="text-xs text-muted">{l}</p><p className="font-display text-2xl font-extrabold text-ink">{v}</p></div>
        ))}
      </section>

      <details className="rounded-2xl bg-white p-4 shadow-card">
        <summary className="cursor-pointer font-bold text-ink">Réglages : conditions et récompenses</summary>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex items-center gap-2"><input type="checkbox" checked={s.openToAll} onChange={(e) => setS({ ...s, openToAll: e.target.checked })} /> Ouvert à tous les agents (sinon : ambassadeurs choisis par l’équipe)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={s.paidCounts} onChange={(e) => setS({ ...s, paidCounts: e.target.checked })} /> Un forfait payé suffit pour être « actif »</label>
          <span />
          <label>Annonces en ligne exigées<input type="number" min={1} className={field} value={s.minListings} onChange={num("minListings")} /></label>
          <label>Durée du lien après le clic (jours)<input type="number" min={1} className={field} value={s.windowDays} onChange={num("windowDays")} /></label>
          <label>Délai pour devenir actif (jours)<input type="number" min={7} className={field} value={s.qualifyDays} onChange={num("qualifyDays")} /></label>
          <label>Délai de garde avant versement (jours)<input type="number" min={0} className={field} value={s.holdDays} onChange={num("holdDays")} /></label>
          <label>Crédits pour l’ambassadeur<input type="number" min={0} step={500} className={field} value={s.rewardCredits} onChange={num("rewardCredits")} /></label>
          <label>Jours de forfait pour l’ambassadeur<input type="number" min={0} className={field} value={s.rewardDays} onChange={num("rewardDays")} /></label>
          <label>Forfait offert s’il n’en a pas
            <select className={field} value={s.rewardPackageId ?? ""} onChange={(e) => setS({ ...s, rewardPackageId: e.target.value || null })}>
              <option value="">Aucun (il garde seulement les crédits)</option>
              {data.packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({fcfa(p.price)} F)</option>)}
            </select>
          </label>
          <label>Crédits de bienvenue pour l’invité<input type="number" min={0} step={500} className={field} value={s.welcomeCredits} onChange={num("welcomeCredits")} /></label>
          <label>Plafond de récompenses par mois et par ambassadeur<input type="number" min={1} className={field} value={s.monthlyCap} onChange={num("monthlyCap")} /></label>
        </div>
        <p className="mt-3 text-xs text-muted">Jours de forfait : le forfait en cours de l’ambassadeur est prolongé ; s’il n’en a pas, il reçoit le forfait choisi ci-dessus pour cette durée.</p>
        <button type="button" disabled={pending} onClick={() => act(() => saveAmbSettingsAction({ ...s, enabled: data.settings.enabled }), "Réglages enregistrés.")}
          className="mt-3 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">Enregistrer</button>
      </details>

      <section className="rounded-2xl bg-white p-4 shadow-card">
        <h2 className="mb-3 font-bold text-ink">Nommer un ambassadeur</h2>
        <form className="grid gap-2 text-sm sm:grid-cols-[1fr_12rem_1fr_auto]"
          onSubmit={(e) => { e.preventDefault(); act(() => addAmbassadorAction(who, code, note), (d) => { setWho(""); setCode(""); setNote(""); return `Ambassadeur ajouté : lien moboo.ci/ambassadeur/${d?.code}`; }); }}>
          <input className="input" required value={who} onChange={(e) => setWho(e.target.value)} placeholder="Numéro ou identifiant du compte" />
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code du lien (facultatif)" />
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note interne (zone, AM…)" />
          <button disabled={pending} className="rounded-xl bg-brand-700 px-4 py-2 font-bold text-white hover:bg-brand-800 disabled:opacity-60">Ajouter</button>
        </form>
      </section>

      <section className="overflow-x-auto rounded-2xl bg-white p-4 shadow-card">
        <h2 className="mb-3 font-bold text-ink">Ambassadeurs ({data.items.length})</h2>
        {!data.items.length ? <p className="text-sm text-muted">Aucun ambassadeur. Commencez par 10 à 20 agents de confiance, choisis avec les account managers.</p> : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-muted"><tr><th className="py-2">Agent</th><th>Lien</th><th className="text-right">Clics</th><th className="text-right">Inscrits</th><th className="text-right">Actifs</th><th className="text-right">À vérifier</th><th className="text-right">Crédits</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((a) => (
                <tr key={a.id} className={a.status !== "active" ? "opacity-60" : ""}>
                  <td className="py-2.5">
                    <p className="font-semibold text-ink">{a.account?.name ?? "Compte supprimé"}</p>
                    <p className="text-xs text-muted">{a.account?.phone}{a.note ? ` · ${a.note}` : ""}</p>
                  </td>
                  <td><a href={inviteLink(base, a.code)} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-brand-800 hover:underline">/ambassadeur/{a.code}</a></td>
                  <td className="text-right">{a.visits}</td>
                  <td className="text-right"><button type="button" className="font-semibold text-brand-800 hover:underline" onClick={() => { setAmbFilter(a.id); setFilter(""); }}>{a.signups}</button></td>
                  <td className="text-right">{a.active}</td>
                  <td className="text-right">{a.review ? <span className="font-bold text-amber-700">{a.review}</span> : 0}</td>
                  <td className="text-right">{fcfa(a.credits)}</td>
                  <td className="text-right">
                    <button type="button" disabled={pending} onClick={() => act(() => updateAmbassadorAction(a.id, { status: a.status === "active" ? "paused" : "active" }), a.status === "active" ? "Lien mis en pause." : "Lien réactivé.")}
                      className="text-xs font-semibold text-slate-600 hover:underline">{a.status === "active" ? "Mettre en pause" : "Réactiver"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-ink">Invités{ambFilter ? ` de ${data.items.find((a) => a.id === ambFilter)?.account?.name ?? ""}` : ""}</h2>
          {ambFilter ? <button type="button" className="text-xs font-semibold text-brand-800 hover:underline" onClick={() => setAmbFilter(null)}>Tous les ambassadeurs</button> : null}
        </div>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          {FILTERS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={"rounded-full px-3 py-1 font-semibold " + (filter === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
              {l}{k ? ` (${data.referrals.filter((r) => r.status === k && (!ambFilter || r.ambassador?.id === ambFilter)).length})` : ""}
            </button>
          ))}
        </div>
        {!refs.length ? <p className="text-sm text-muted">Aucun invité ici.</p> : (
          <ul className="divide-y divide-slate-100">
            {refs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {r.account?.name ?? "Compte supprimé"} <span className="font-normal text-muted">{r.account?.phone}{r.account && !r.account.phoneVerified ? " (numéro non vérifié)" : ""}</span>
                  </p>
                  <p className="text-xs text-muted">
                    Invité par {r.ambassador?.name ?? "—"} · inscrit le {date(r.createdAt)} · {r.listings} annonce{r.listings > 1 ? "s" : ""} en ligne
                    {r.releaseAt && r.status === "holding" ? ` · versement le ${date(r.releaseAt)}` : ""}
                    {r.status === "rewarded" ? ` · versé le ${date(r.rewardedAt)} : ${fcfa(r.rewardCredits)} crédits${r.rewardDays ? ` + ${r.rewardDays} j` : ""}, bienvenue ${fcfa(r.welcomeCredits)}` : ""}
                    {r.decidedBy ? ` · décidé par ${r.decidedBy}` : ""}{r.reason ? ` · ${r.reason}` : ""}
                  </p>
                  {r.flags.length ? <p className="mt-1 flex flex-wrap gap-1">{r.flags.map((f) => <span key={f.key} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">⚠ {f.label}</span>)}</p> : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + (STATUS_TONE[r.status] ?? "")}>{r.statusLabel}</span>
                  {["review", "holding"].includes(r.status) ? (
                    <button type="button" disabled={pending} onClick={() => act(() => decideReferralAction(r.id, "approve"), "Récompenses versées.")}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60">{r.status === "review" ? "Valider" : "Verser maintenant"}</button>
                  ) : null}
                  {!["rewarded", "rejected"].includes(r.status) ? (
                    <button type="button" disabled={pending} onClick={() => { const why = window.prompt("Motif du refus (visible dans le back-office) :", "Même personne que l’ambassadeur"); if (why !== null) act(() => decideReferralAction(r.id, "reject", why), "Invité refusé : rien ne sera versé."); }}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Refuser</button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
