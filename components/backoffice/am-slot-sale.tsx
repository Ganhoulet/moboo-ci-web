"use client";

import { useState, useTransition } from "react";
import type { AdZone } from "@/lib/ads";
import { SLOT_ORDER, TYPE_LABEL, type AdType, type SlotCatalog, type SlotOffer } from "@/lib/ad-slots";
import { CreativeInput, slotQuote } from "@/components/ad-slots-tab";
import { amSellSlotAction, amUploadCreativeAction, type AmSaleResult } from "@/app/admin/comptes/publicite/actions";

const n = (v: number) => Math.round(v).toLocaleString("fr-FR");

/** Formulaire de vente directe d'un emplacement par un account manager. */
export function AmSlotSale({ catalog, zones }: { catalog: SlotCatalog; zones: AdZone[] }) {
  const offers = SLOT_ORDER.map((id) => catalog.slots.find((s) => s.id === id)).filter((s): s is SlotOffer => !!s && s.enabled);
  const [pending, start] = useTransition();
  const [res, setRes] = useState<AmSaleResult | null>(null);
  const [f, setF] = useState({ clientPhone: "", slot: (offers[0]?.id ?? "") as string, title: "", imageUrl: "", imageMobileUrl: "", ctaLabel: "Découvrir", ctaUrl: "", zones: [] as string[], types: [] as AdType[], months: 1, units: 1 });
  const slot = offers.find((s) => s.id === f.slot);
  const launch = catalog.launch?.pct ?? 0;
  const q = slot ? slotQuote(slot, launch, slot.perSend ? "send" : "month", f.months, f.units, f.zones.length) : null;
  if (!slot || !q) return <p className="text-sm text-muted">Aucun emplacement n’est proposé (Publicité › Tarifs).</p>;

  const sell = (sendPayLink: boolean) => start(async () => {
    setRes(null);
    setRes(await amSellSlotAction({ ...f, imageMobileUrl: f.imageMobileUrl || undefined, billing: slot.perSend ? "send" : "month", sendPayLink }));
  });

  return (
    <form className="grid gap-4 rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); sell(false); }}>
      <label className="block text-sm font-semibold">Numéro du client (compte Moboo.ci)<input className="input mt-1" required value={f.clientPhone} onChange={(e) => setF({ ...f, clientPhone: e.target.value })} placeholder="07 00 00 00 01" /></label>
      <label className="block text-sm font-semibold">Emplacement
        <select className="input mt-1" value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value, imageUrl: "", imageMobileUrl: "" })}>
          {offers.map((s) => <option key={s.id} value={s.id}>{s.label} — {n(s.monthNet)} {s.perSend ? "/ envoi" : s.perZone ? "/ mois / zone" : "/ mois"}</option>)}
        </select>
      </label>
      <div className="space-y-4 lg:col-span-2">
        <CreativeInput slot={slot} variant="main" value={f.imageUrl} onChange={(url) => setF({ ...f, imageUrl: url })} upload={amUploadCreativeAction} />
        {slot.formats.mobile ? <CreativeInput slot={slot} variant="mobile" value={f.imageMobileUrl} onChange={(url) => setF({ ...f, imageMobileUrl: url })} upload={amUploadCreativeAction} /> : null}
      </div>
      <label className="block text-sm font-semibold">Nom de la publicité<input className="input mt-1" required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Lien de destination<input className="input mt-1" required value={f.ctaUrl} onChange={(e) => setF({ ...f, ctaUrl: e.target.value })} placeholder="https://… ou /prestataires/…" /></label>
      <label className="block text-sm font-semibold">Zones {slot.perZone ? "(au moins une, prix par zone)" : "(vide = partout)"}
        <select multiple className="input mt-1 h-28" value={f.zones} onChange={(e) => setF({ ...f, zones: [...e.target.selectedOptions].map((o) => o.value) })}>
          {zones.map((z) => <option key={z.zone} value={z.zone}>{z.label}</option>)}
        </select>
      </label>
      <div className="space-y-3 text-sm">
        <fieldset>
          <legend className="font-semibold">Type d’annonces (vide = toutes)</legend>
          {(Object.keys(TYPE_LABEL) as AdType[]).map((t) => (
            <label key={t} className="mt-1 flex items-center gap-2"><input type="checkbox" checked={f.types.includes(t)} onChange={(e) => setF({ ...f, types: e.target.checked ? [...f.types, t] : f.types.filter((x) => x !== t) })} /> {TYPE_LABEL[t]}</label>
          ))}
        </fieldset>
        {slot.perSend
          ? <label className="block font-semibold">Envois<input className="input mt-1 w-24" type="number" min={1} max={100} value={f.units} onChange={(e) => setF({ ...f, units: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} /></label>
          : <label className="block font-semibold">Pack mensuel (mois)<input className="input mt-1 w-24" type="number" min={1} max={12} value={f.months} onChange={(e) => setF({ ...f, months: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /></label>}
      </div>
      <div className="lg:col-span-2">
        <p className="text-sm">Total : {launch ? <span className="mr-1 text-muted line-through">{n(q.gross)}</span> : null}<strong className="font-display text-lg text-ink">{n(q.price)} crédits</strong>{launch ? ` (remise de lancement −${launch} %)` : ""}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={pending || !f.imageUrl || (slot.perZone && !f.zones.length)} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">Créer et activer</button>
          <button type="button" disabled={pending || !f.clientPhone} onClick={() => sell(true)} className="rounded-md bg-white px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Lien de paiement au client</button>
        </div>
        {res ? (
          <div className={"mt-3 rounded-md px-3 py-2 text-sm " + (!res.ok ? "bg-red-50 text-red-700" : res.needTopup ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800")}>
            {!res.ok ? res.error : res.needTopup ? (
              <>
                {res.client} a {n(res.balance)} crédits : il manque {n(res.missing)} crédits pour {n(res.price)}.
                {res.paymentUrl ? <> Lien de paiement à lui envoyer : <a href={res.paymentUrl} target="_blank" rel="noopener noreferrer" className="break-all font-semibold underline">{res.paymentUrl}</a></> : " Cliquez sur « Lien de paiement au client » pour obtenir le lien."}
              </>
            ) : <>Campagne activée pour {res.client} ({n(res.price)} crédits){res.endsAt ? `, jusqu’au ${new Date(res.endsAt).toLocaleDateString("fr-FR")}` : ""}.</>}
          </div>
        ) : null}
      </div>
    </form>
  );
}
