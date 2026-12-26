"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatXOF } from "@/lib/api";
import { fmtDate } from "@/components/backoffice/ui";
import {
  activateOrgAnnualAction, assignMoboociAction, setOrgAccessAction, setOrgCatalogAction, setOrgTermsAction, setProPlanAction, stopMoboociAction,
  type ClientPlans, type OrgPlan,
} from "@/app/admin/utilisateurs/forfaits-actions";

const btn = "rounded-md px-3 py-1.5 text-sm font-semibold transition disabled:opacity-50";
const primary = `${btn} bg-brand-700 text-white hover:bg-brand-800`;
const ghost = `${btn} border border-slate-300 text-slate-700 hover:bg-slate-50`;
const APP: Record<string, string> = { resi: "Moboo Resi", event: "Moboo Event" };
const STATE: Record<string, { label: string; cls: string }> = {
  TRIAL: { label: "Essai", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  ACTIVE: { label: "Actif", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  EXPIRED: { label: "Échu", cls: "bg-rose-50 text-rose-800 ring-rose-200" },
  CANCELLED: { label: "Annulé", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  NOUVEAU: { label: "Essai (pas encore ouvert)", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
};
const Badge = ({ s }: { s: { label: string; cls: string } }) => <span className={`rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${s.cls}`}>{s.label}</span>;

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: done } : { ok: false, text: r.error || "Échec." });
    if (r.ok) router.refresh();
  });
  const Msg = () => (msg ? <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p> : null);
  return { pending, run, Msg };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
      <h3 className="font-display text-sm font-extrabold text-ink">{title}</h3>
      {children}
    </div>
  );
}

/* ─── Moboo.ci ─────────────────────────────────────────────────────────── */
function MoboociBlock({ id, d, canEdit }: { id: string; d: ClientPlans; canEdit: boolean }) {
  const { pending, run, Msg } = useAct();
  const [pkg, setPkg] = useState(d.catalog.mobooci[0]?.id ?? "");
  const [mode, setMode] = useState<"paid" | "offered">("offered");
  const c = d.mobooci.current;
  return (
    <Section title="Moboo.ci — forfait d’annonces">
      <p className="text-sm text-slate-700">
        {c ? <>Forfait <strong>{c.packageName}</strong> jusqu’au {fmtDate(c.endsAt)} · {c.listings < 0 ? "annonces illimitées" : `${c.listings} annonces`} · vedettes {c.featuredUsed}/{c.featured}</> : "Aucun forfait en cours."}
      </p>
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <select className="input text-sm" value={pkg} onChange={(e) => setPkg(e.target.value)}>
            {d.catalog.mobooci.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatXOF(p.price)} · {p.durationDays} j</option>)}
          </select>
          <select className="input text-sm" value={mode} onChange={(e) => setMode(e.target.value as "paid" | "offered")}>
            <option value="offered">Offert (0 F)</option>
            <option value="paid">Payé hors ligne (espèces, Wave…)</option>
          </select>
          <button className={primary} disabled={pending || !pkg} onClick={() => run(() => assignMoboociAction(id, { packageId: pkg, mode }), "Forfait Moboo.ci attribué ✓")}>Attribuer</button>
          {c ? <button className={ghost} disabled={pending} onClick={() => confirm("Arrêter le forfait Moboo.ci en cours ?") && run(() => stopMoboociAction(id), "Forfait arrêté ✓")}>Arrêter</button> : null}
        </div>
      ) : null}
      {!d.catalog.mobooci.length && canEdit ? <p className="text-xs text-muted">Aucun forfait actif dans Immobilier › Forfaits.</p> : null}
      <Msg />
    </Section>
  );
}

/* ─── Moboo Pro ────────────────────────────────────────────────────────── */
function ProBlock({ id, d, canEdit }: { id: string; d: ClientPlans; canEdit: boolean }) {
  const { pending, run, Msg } = useAct();
  const p = d.pro;
  const [plan, setPlan] = useState(p?.plan && p.plan !== "starter" ? p.plan : "pro");
  const [days, setDays] = useState(30);
  const [credits, setCredits] = useState("");
  const label = (k: string) => d.catalog.pro.find((x) => x.key === k)?.label ?? k;
  return (
    <Section title="Moboo Pro — application des agences">
      {!p ? <p className="text-sm text-muted">Aucun compte Moboo Pro relié à ce client.</p> : (
        <>
          <p className="text-sm text-slate-700">
            Forfait <strong>{label(p.plan)}</strong>{p.active && p.expiresAt ? ` jusqu’au ${fmtDate(p.expiresAt)}` : ""} · {p.edlCredits} crédit(s) d’état des lieux
            {p.sharedWithAgency ? <> · <span className="text-amber-800">partagé avec l’agence {p.sharedWithAgency} (la modification s’applique à l’agence)</span></> : null}
          </p>
          {canEdit ? (
            <div className="flex flex-wrap items-center gap-2">
              <select className="input text-sm" value={plan} onChange={(e) => setPlan(e.target.value)}>
                {d.catalog.pro.map((x) => <option key={x.key} value={x.key}>{x.key === "starter" ? "Gratuit (retirer l’abonnement)" : `${x.label} — ${formatXOF(x.price)}/mois`}</option>)}
              </select>
              {plan !== "starter" ? <label className="flex items-center gap-1 text-sm">pour <input type="number" min={1} max={3650} className="input w-20 text-sm" value={days} onChange={(e) => setDays(Number(e.target.value))} /> jours</label> : null}
              <label className="flex items-center gap-1 text-sm">crédits EDL <input type="number" min={0} placeholder="inchangé" className="input w-24 text-sm" value={credits} onChange={(e) => setCredits(e.target.value)} /></label>
              <button className={primary} disabled={pending} onClick={() => run(() => setProPlanAction(id, { plan, days, ...(credits !== "" ? { edlCredits: Number(credits) } : {}) }), "Forfait Moboo Pro mis à jour ✓")}>Enregistrer</button>
            </div>
          ) : null}
          <p className="text-xs text-muted">Les jours partent de l’échéance actuelle si l’abonnement est encore actif.</p>
        </>
      )}
      <Msg />
    </Section>
  );
}

/** Durée en cours, dite simplement. */
const CYCLE: Record<string, string> = { QUARTERLY: "3 mois", SEMESTER: "6 mois", ANNUAL: "1 an" };

/** Forfait 1 an : activé ici, compte par compte. Le client ne le voit pas dans ses choix. */
function AnnualBlock({ id, o, plans }: { id: string; o: OrgPlan; plans: ClientPlans["catalog"]["resiEvent"] }) {
  const { pending, run, Msg } = useAct();
  const paid = plans.filter((p) => p.code !== "DECOUVERTE");
  const [plan, setPlan] = useState(paid.some((p) => p.code === o.plan) ? o.plan! : paid.find((p) => p.code === "PRO")?.code ?? paid[0]?.code ?? "");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const chosen = paid.find((p) => p.code === plan);
  const after = o.state === "ACTIVE" && o.plan === plan && o.endsAt && new Date(o.endsAt) > new Date() ? o.endsAt : null;
  const total = Number(amount) || 0;
  if (!paid.length) return null;
  return (
    <div className="space-y-2 rounded-md bg-white p-3 ring-1 ring-slate-200">
      <p className="text-sm font-bold text-ink">Forfait 1 an (offre spéciale)</p>
      <div className="flex flex-wrap items-center gap-2">
        <select className="input text-sm" aria-label="Forfait à activer 1 an" value={plan} onChange={(e) => setPlan(e.target.value)}>
          {paid.map((p) => <option key={p.code} value={p.code}>{p.name}{p.annualPrice ? ` — ${formatXOF(p.annualPrice)}/an` : ""}</option>)}
        </select>
        <label className="flex items-center gap-1 text-sm">Montant encaissé <input type="number" min={0} placeholder="0 = offert" className="input w-28 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} /> F</label>
        <input className="input min-w-[10rem] flex-1 text-sm" placeholder="Raison (facultatif)" aria-label="Raison" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className={primary} disabled={pending || !plan}
          onClick={() => confirm(`Activer ${chosen?.name ?? plan} pour 1 an sur « ${o.name} » (${total ? `${formatXOF(total)} encaissés` : "offert"}) ?`)
            && run(() => activateOrgAnnualAction(id, o.id, { plan, amount: total, ...(note.trim() ? { note: note.trim() } : {}) }), "Forfait 1 an activé ✓")}>Activer 1 an</button>
      </div>
      <p className="text-xs text-muted">{after ? `L’année s’ajoute après le ${fmtDate(after)}.` : "L’année commence aujourd’hui."} Sans renouvellement automatique. Le client choisit lui-même 1, 3 ou 6 mois ; le forfait 1 an s’active seulement ici.</p>
      <Msg />
    </div>
  );
}

/* ─── Moboo Resi / Event ───────────────────────────────────────────────── */
function OrgBlock({ id, o, d, canEdit }: { id: string; o: OrgPlan; d: ClientPlans; canEdit: boolean }) {
  const { pending, run, Msg } = useAct();
  const [plan, setPlan] = useState("");
  const [days, setDays] = useState("30");
  const [until, setUntil] = useState("");
  const [price, setPrice] = useState(o.customPrice ? String(o.customPrice) : "");
  const [disc, setDisc] = useState(o.discountPercent ? String(o.discountPercent) : "");
  const [note, setNote] = useState(o.note ?? "");
  const st = STATE[o.state ?? ""] ?? { label: o.state ?? "—", cls: "bg-slate-100 text-slate-700 ring-slate-200" };
  const plans = o.planApp === "event" ? d.catalog.event ?? d.catalog.resiEvent : d.catalog.resiEvent;
  const apps = o.apps.length ? o.apps.map((a) => APP[a] ?? a).join(" + ") : "Moboo Resi / Event";
  return (
    <Section title={`${apps} — ${o.name}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
        Forfait <strong>{o.planName ?? "Pro (essai)"}{o.state === "ACTIVE" && o.cycle && CYCLE[o.cycle] ? ` · ${CYCLE[o.cycle]}` : ""}</strong> <Badge s={st} />
        {o.endsAt ? <span>jusqu’au {fmtDate(o.endsAt)}{o.inGrace ? " (délai de grâce)" : ""}</span> : null}
        {o.customPrice ? <span>· prix spécial {formatXOF(o.customPrice)}/mois</span> : o.discountPercent ? <span>· remise {o.discountPercent} %</span> : null}
      </p>
      {o.planApp ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <span>Tarifs appliqués : <strong>{APP[o.planApp]}</strong> ({o.planAppForced ? "choisi par l’équipe" : "reconnu automatiquement"})</span>
          {canEdit ? (
            <select className="input text-sm" aria-label="Tarifs appliqués à ce compte" disabled={pending} value={o.planAppForced ? o.planApp : "auto"}
              onChange={(e) => { setPlan(""); run(() => setOrgCatalogAction(id, o.id, e.target.value as "resi" | "event" | "auto"), "Tarifs du compte mis à jour ✓"); }}>
              <option value="auto">Automatique</option>
              <option value="resi">Moboo Resi</option>
              <option value="event">Moboo Event</option>
            </select>
          ) : null}
        </div>
      ) : null}
      {o.note ? <p className="text-xs text-muted">Note : {o.note}</p> : null}
      {!o.enforced ? <p className="text-xs text-amber-800">« Application des forfaits » est éteinte : pour l’instant, toutes les fonctions restent ouvertes à tous.</p> : null}
      {canEdit ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select className="input text-sm" value={plan} onChange={(e) => setPlan(e.target.value)}>
              <option value="">Garder le forfait</option>
              {plans.map((p) => <option key={p.code} value={p.code}>{p.name}{p.monthlyPrice ? ` — ${formatXOF(p.monthlyPrice)}/mois` : ""}</option>)}
            </select>
            <label className="flex items-center gap-1 text-sm">jours <input type="number" className="input w-20 text-sm" value={days} onChange={(e) => { setDays(e.target.value); setUntil(""); }} title="Négatif pour raccourcir" /></label>
            <label className="flex items-center gap-1 text-sm">ou jusqu’au <input type="date" className="input text-sm" value={until} onChange={(e) => { setUntil(e.target.value); setDays(""); }} /></label>
            <button className={primary} disabled={pending || (!plan && !until && !Number(days))}
              onClick={() => run(() => setOrgAccessAction(id, o.id, { ...(plan ? { plan } : {}), ...(until ? { until } : Number(days) ? { days: Number(days) } : {}) }), "Forfait mis à jour ✓")}>Appliquer</button>
          </div>
          <p className="text-xs text-muted">Jours positifs = prolonger, négatifs = raccourcir. Sans durée, un nouveau forfait court jusqu’à l’échéance actuelle (ou 30 jours).</p>
          <AnnualBlock id={id} o={o} plans={plans} />
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2">
            <label className="flex items-center gap-1 text-sm">Prix spécial <input type="number" min={0} placeholder="aucun" className="input w-24 text-sm" value={price} onChange={(e) => setPrice(e.target.value)} /> F/mois</label>
            <label className="flex items-center gap-1 text-sm">ou remise <input type="number" min={0} max={100} placeholder="0" className="input w-16 text-sm" value={disc} onChange={(e) => setDisc(e.target.value)} /> %</label>
            <input className="input min-w-[12rem] flex-1 text-sm" placeholder="Note interne (raison)" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className={ghost} disabled={pending}
              onClick={() => run(() => setOrgTermsAction(id, o.id, { customMonthlyPrice: Number(price) || 0, discountPercent: Number(disc) || 0, note }), "Conditions enregistrées ✓")}>Enregistrer les conditions</button>
          </div>
          <p className="text-xs text-muted">Le prix spécial ou la remise s’appliquent aux prochains paiements du client (le prix spécial prime). Laisser vide pour retirer.</p>
        </>
      ) : null}
      <Msg />
    </Section>
  );
}

/** Fiche utilisateur › Forfaits : Moboo.ci, Moboo Pro et Moboo Resi / Event au même endroit. */
export function ClientPlansPanel({ id, data, canEdit }: { id: string; data: ClientPlans; canEdit: boolean }) {
  return (
    <div className="space-y-3">
      <MoboociBlock id={id} d={data} canEdit={canEdit} />
      <ProBlock id={id} d={data} canEdit={canEdit} />
      {data.orgs.length
        ? data.orgs.map((o) => <OrgBlock key={o.id} id={id} o={o} d={data} canEdit={canEdit} />)
        : <Section title="Moboo Resi / Event"><p className="text-sm text-muted">Ce client n’est propriétaire d’aucun compte Resi ou Event relié.</p></Section>}
      {!canEdit ? <p className="text-xs text-muted">Lecture seule : il faut le droit « Forfaits et factures » pour modifier.</p> : null}
    </div>
  );
}
