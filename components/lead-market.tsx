"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { buyLeadPackAction, reportLeadAction, unlockLeadAction } from "@/app/mon-espace/bourse/actions";

type Lead = {
  id: string; name: string; purpose: string; propType: string; city: string; commune: string; quartier: string | null; budgetMax: number | null; bedrooms: number | null;
  moveDate: string | null; message: string; urgent: boolean; price: number; left: number; createdAt: string; myZone?: boolean;
};
type Unlocked = Lead & { phone: string; email: string | null; purchaseId: string; paid: number; boughtAt: string; reported: boolean; refunded: boolean; closed: boolean };
type Pack = { index: number; count: number; price: number; unit: number };
type Pricing = { mode: "free" | "paid"; paidFrom: string | null; packs: Pack[]; tokens: number; prices: { rent: number; furnished: number; buy: number } };
type Data = { balance: number; communes: string[]; open: Lead[]; unlocked: (Unlocked & { usedToken?: boolean })[]; pricing?: Pricing };

const PURPOSE: Record<string, string> = { rent: "Location", buy: "Achat", furnished: "Meublé / séjour" };
const n = (v: number) => v.toLocaleString("fr-FR");
const ago = (d: string) => { const h = Math.round((Date.now() - new Date(d).getTime()) / 3_600_000); return h < 1 ? "à l’instant" : h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`; };

/** Liste des demandes (coordonnées masquées) et contacts débloqués. */
export function LeadMarket({ data, commune, purpose }: { data: Data; commune: string; purpose: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const filter = (k: string, v: string) => { const p = new URLSearchParams({ ...(commune ? { commune } : {}), ...(purpose ? { purpose } : {}), [k]: v }); if (!v) p.delete(k); router.push(`/mon-espace/bourse?${p}`); };
  // Avant la mise à jour du serveur : comportement d'origine (payant, au contact).
  const pricing: Pricing = data.pricing ?? { mode: "paid", paidFrom: null, packs: [], tokens: 0, prices: { rent: 0, furnished: 0, buy: 0 } };
  const free = pricing.mode === "free";
  const costOf = (l: Lead) => (free || l.price <= 0 ? "free" : pricing.tokens > 0 ? "token" : "credits");
  const unlock = (l: Lead) => {
    const cost = costOf(l);
    if (cost === "credits" && l.price > data.balance) return setMsg({ ok: false, text: `Solde insuffisant (${n(data.balance)} F) : rechargez vos crédits${pricing.packs.length ? " ou prenez un lot de demandes" : ""}.` });
    if (cost === "credits" && !window.confirm(`Débloquer ce contact pour ${n(l.price)} F ?`)) return;
    if (cost === "token" && !window.confirm(`Débloquer ce contact avec 1 de vos ${pricing.tokens} contacts prépayés ?`)) return;
    start(async () => { const r = await unlockLeadAction(l.id); setMsg(r.ok ? { ok: true, text: "Contact débloqué : appelez vite !" } : { ok: false, text: r.error! }); });
  };
  const buyPack = (p: Pack) => {
    if (p.price > data.balance) return setMsg({ ok: false, text: `Solde insuffisant (${n(data.balance)} F) pour ce lot : rechargez vos crédits.` });
    if (!window.confirm(`Acheter ${p.count} demandes pour ${n(p.price)} F (${n(p.unit)} F le contact) ?`)) return;
    start(async () => { const r = await buyLeadPackAction(p.index); setMsg(r.ok ? { ok: true, text: `Lot ajouté : vous avez ${r.tokens} contacts prépayés.` } : { ok: false, text: r.error! }); });
  };
  const paidDay = pricing.paidFrom ? new Date(`${pricing.paidFrom}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
  const report = (u: Unlocked) => {
    const reason = window.prompt("Quel est le problème ? (faux numéro, ne répond pas, déjà trouvé…)");
    if (!reason) return;
    start(async () => { const r = await reportLeadAction(u.purchaseId, reason); setMsg(r.ok ? { ok: true, text: r.refunded ? "Signalé et remboursé." : "Signalé : l’équipe Moboo vérifie et vous rembourse si c’est confirmé." } : { ok: false, text: r.error! }); });
  };
  const chip = (on: boolean) => "rounded-full px-3 py-1 text-sm font-semibold " + (on ? "bg-ink text-white" : "bg-white ring-1 ring-slate-300");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {free ? <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">Contacts gratuits</span>
          : <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-900">Solde : {n(data.balance)} F{pricing.tokens ? ` · ${pricing.tokens} contact${pricing.tokens > 1 ? "s" : ""} prépayé${pricing.tokens > 1 ? "s" : ""}` : ""}</span>}
        {[["", "Tout"], ["rent", "Location"], ["buy", "Achat"], ["furnished", "Meublé"]].map(([k, l]) => <button key={k} type="button" onClick={() => filter("purpose", k)} className={chip(purpose === k)}>{l}</button>)}
        <select value={commune} onChange={(e) => filter("commune", e.target.value)} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-sm" aria-label="Commune">
          <option value="">Toutes les communes</option>{data.communes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {free ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <b>Les contacts sont gratuits pour le moment.</b> Débloquez les demandes de vos communes et appelez les clients.
          {paidDay ? <> À partir du <b>{paidDay}</b>, le contact deviendra payant{pricing.prices.rent ? ` : location ${n(pricing.prices.rent)} F, meublé ${n(pricing.prices.furnished)} F, achat ${n(pricing.prices.buy)} F` : ""}{pricing.packs.length ? `, ou par lot (${pricing.packs.map((p) => `${p.count} demandes : ${n(p.price)} F`).join(" · ")})` : ""}.</> : null}
        </p>
      ) : pricing.packs.length ? (
        <section className="rounded-2xl bg-white p-4 shadow-card">
          <h2 className="font-bold text-ink">Lots de demandes <span className="text-sm font-normal text-muted">(moins cher à l’unité, valables pour toutes les communes)</span></h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {pricing.packs.map((p) => (
              <button key={p.index} type="button" disabled={pending} onClick={() => buyPack(p)} className="rounded-xl bg-white px-4 py-2 text-left text-sm ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-60">
                <b className="block text-ink">{p.count} demandes · {n(p.price)} F</b><span className="text-xs text-muted">soit {n(p.unit)} F le contact</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
      {msg ? <p className={"rounded-xl p-3 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800")}>{msg.text}</p> : null}

      {data.unlocked.length ? (
        <section className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="font-bold text-ink">Mes contacts débloqués ({data.unlocked.length})</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {data.unlocked.map((u) => (
              <li key={u.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{u.name} · {PURPOSE[u.purpose]} {u.propType} à {u.commune}{u.quartier ? ` (${u.quartier})` : ""}{u.budgetMax ? ` · ≤ ${n(u.budgetMax)} F` : ""}</p>
                  {u.message ? <p className="text-ink">{u.message}</p> : null}
                  <p className="text-xs text-muted">Débloqué {ago(u.boughtAt)} · {u.usedToken ? "1 contact prépayé" : u.paid > 0 ? `${n(u.paid)} F` : "gratuit"}{u.closed ? " · le client a fermé sa demande" : ""}{u.refunded ? " · remboursé" : u.reported ? " · signalé, en vérification" : ""}</p>
                </div>
                <a href={`tel:${u.phone}`} className="rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white">📞 {u.phone}</a>
                <a href={`https://wa.me/${u.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${u.name.split(" ")[0]}, j’ai vu votre recherche sur Moboo.ci (${u.propType} à ${u.commune}). J’ai des biens à vous proposer.`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white">WhatsApp</a>
                {!u.reported ? <button type="button" disabled={pending} onClick={() => report(u)} className="text-xs font-semibold text-red-700">Signaler</button> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 font-bold text-ink">Demandes disponibles ({data.open.length})</h2>
        {!data.open.length ? <p className="rounded-2xl bg-white p-6 text-sm text-muted shadow-card">Aucune demande pour ces critères pour le moment. Vous êtes prévenu dès qu’une demande arrive dans votre commune.</p> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.open.map((l) => (
            <article key={l.id} className={"flex flex-col rounded-2xl bg-white p-4 shadow-card ring-1 " + (l.urgent ? "ring-red-200" : "ring-slate-200")}>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase">
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-900">{PURPOSE[l.purpose]}</span>
                {l.urgent ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-800">Urgent</span> : null}
                {l.myZone ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">Ma zone</span> : null}
                <span className="ml-auto font-semibold normal-case text-muted">{ago(l.createdAt)}</span>
              </div>
              <p className="mt-2 font-display text-lg font-extrabold leading-tight text-ink">{l.propType || "Bien"} à {l.commune}</p>
              <p className="text-sm text-muted">{[l.quartier, l.budgetMax ? `≤ ${n(l.budgetMax)} F` : null, l.bedrooms ? `${l.bedrooms}+ ch.` : null, l.moveDate ? `pour le ${new Date(l.moveDate).toLocaleDateString("fr-FR")}` : null].filter(Boolean).join(" · ")}</p>
              {l.message ? <p className="mt-2 line-clamp-3 text-sm text-ink">« {l.message} »</p> : null}
              <p className="mt-2 text-xs text-muted">{l.name} · ☎ •• •• •• •• ·· · {l.left} place(s) restante(s)</p>
              <button type="button" disabled={pending} onClick={() => unlock(l)} className="mt-auto pt-3">
                <span className="block w-full rounded-xl bg-accent-600 py-2.5 text-sm font-bold text-white hover:bg-accent-700">Débloquer le contact · {costOf(l) === "free" ? "gratuit" : costOf(l) === "token" ? "1 contact prépayé" : `${n(l.price)} F`}</span>
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
