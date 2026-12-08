"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { announcePricingAction, leadStatusAction, refundPurchaseAction } from "@/app/admin/publicite/bourse/actions";

type Buyer = { id: string; name: string; price: number; createdAt: string; reportReason: string | null; reportedAt: string | null; refunded: boolean };
type Lead = { id: string; name: string; phone: string; purpose: string; propType: string; commune: string; quartier: string | null; budgetMax: number | null; urgent: boolean; price: number; maxBuyers: number; soldCount: number; status: string; createdAt: string; buyers: Buyer[] };
type Pricing = { mode: "free" | "paid"; paidFrom: string | null; packs: { index: number; count: number; price: number; unit: number }[]; prices: { rent: number; furnished: number; buy: number }; agents: number };
type Data = { pricing?: Pricing; stats: { open: number; leads30: number; sold30: number; revenue30: number; toReview: number }; leads: Lead[] };

const PURPOSE: Record<string, string> = { rent: "Location", buy: "Achat", furnished: "Meublé" };
const n = (v: number) => v.toLocaleString("fr-FR");

/** Suivi de la Bourse : chiffres du mois, demandes, acheteurs, signalements à rembourser. */
export function LeadMarketAdmin({ data }: { data: Data }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const pr = data.pricing;
  const paidDay = pr?.paidFrom ? new Date(`${pr.paidFrom}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
  const tile = (l: string, v: string, warn = false) => <div className={"rounded-lg p-3 ring-1 " + (warn ? "bg-amber-50 ring-amber-200" : "bg-white ring-slate-200")}><p className="text-xs text-muted">{l}</p><p className="text-xl font-extrabold text-ink">{v}</p></div>;
  return (
    <div className="space-y-4">
      {pr ? (
        <section className={"space-y-2 rounded-lg p-4 text-sm ring-1 " + (pr.mode === "free" ? "bg-emerald-50 text-emerald-950 ring-emerald-200" : "bg-white text-ink ring-slate-200")}>
          <p>
            <b>{pr.mode === "free" ? "Contacts gratuits pour le moment." : "Contacts payants."}</b>{" "}
            {pr.mode === "free" ? (paidDay ? <>Passage au payant prévu le <b>{paidDay}</b>.</> : "Aucune date de passage au payant n’est fixée.") : null}{" "}
            Prix au contact : location {n(pr.prices.rent)} F, meublé {n(pr.prices.furnished)} F, achat {n(pr.prices.buy)} F.{" "}
            {pr.packs.length ? <>Lots : {pr.packs.map((p) => `${p.count} demandes pour ${n(p.price)} F`).join(" · ")}.</> : "Aucun lot proposé."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/publicite/bourse/reglages" className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300">Changer (gratuit, date, prix, lots)</Link>
            <button
              type="button" disabled={pending}
              onClick={() => {
                if (!window.confirm(`Prévenir les ${n(pr.agents)} agents du passage au payant${paidDay ? ` le ${paidDay}` : ""} ? Ils reçoivent une notification et un e-mail avec les prix et les lots. À faire une seule fois.`)) return;
                start(async () => { const r = await announcePricingAction(); setMsg({ ok: r.ok, text: r.ok ? r.info! : r.error! }); });
              }}
              className="rounded-md bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {pending ? "Envoi…" : `Prévenir les ${n(pr.agents)} agents du passage au payant`}
            </button>
            {msg ? <span className={"text-xs font-semibold " + (msg.ok ? "text-emerald-800" : "text-rose-700")}>{msg.text}</span> : null}
          </div>
        </section>
      ) : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tile("Demandes ouvertes", n(data.stats.open))}{tile("Demandes (30 j)", n(data.stats.leads30))}{tile("Contacts vendus (30 j)", n(data.stats.sold30))}
        {tile("Chiffre (30 j)", `${n(data.stats.revenue30)} F`)}{tile("Signalements à traiter", n(data.stats.toReview), data.stats.toReview > 0)}
      </div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr><th className="p-3">Demande</th><th className="p-3">Demandeur</th><th className="p-3">Vendue</th><th className="p-3">Agents</th><th className="p-3">État</th></tr></thead>
          <tbody>
            {data.leads.map((l) => (
              <tr key={l.id} className="border-t border-slate-100 align-top">
                <td className="p-3"><b className="text-ink">{PURPOSE[l.purpose]} · {l.propType} à {l.commune}</b>{l.urgent ? <span className="ml-1 rounded bg-red-100 px-1 text-[10px] font-bold text-red-800">URGENT</span> : null}<br /><span className="text-xs text-muted">{l.quartier ? `${l.quartier} · ` : ""}{l.budgetMax ? `≤ ${n(l.budgetMax)} F · ` : ""}{new Date(l.createdAt).toLocaleDateString("fr-FR")} · {n(l.price)} F le contact</span></td>
                <td className="p-3 text-xs">{l.name}<br /><a href={`tel:${l.phone}`} className="text-brand-800">{l.phone}</a></td>
                <td className="p-3 text-xs">{l.soldCount} / {l.maxBuyers}</td>
                <td className="p-3 text-xs">
                  {l.buyers.map((b) => (
                    <div key={b.id} className="mb-1">
                      {b.name || "Agent"} · {n(b.price)} F{b.refunded ? " · remboursé" : ""}
                      {b.reportedAt && !b.refunded ? <> · <span className="text-red-700">signalé : {b.reportReason}</span> <button type="button" disabled={pending} onClick={() => start(async () => { await refundPurchaseAction(b.id); })} className="ml-1 rounded bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">Rembourser</button></> : null}
                    </div>
                  ))}
                  {!l.buyers.length ? <span className="text-muted">—</span> : null}
                </td>
                <td className="p-3">
                  <select defaultValue={l.status} disabled={pending} onChange={(e) => { const v = e.target.value; if (v !== "spam" || window.confirm("Marquer comme fausse demande ? Tous les agents sont remboursés.")) start(async () => { await leadStatusAction(l.id, v); }); }} className="rounded border border-slate-300 px-1 py-0.5 text-xs" aria-label="État">
                    <option value="open">Ouverte</option><option value="closed">Fermée</option><option value="spam">Fausse demande</option>{l.status === "expired" ? <option value="expired" disabled>Expirée</option> : null}
                  </select>
                </td>
              </tr>
            ))}
            {!data.leads.length ? <tr><td colSpan={5} className="p-6 text-center text-muted">Aucune demande pour le moment. Faites connaître la page /je-cherche (site, réseaux sociaux, affiches).</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
