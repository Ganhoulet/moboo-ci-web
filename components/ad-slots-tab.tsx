"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AdZone } from "@/lib/ads";
import { SLOT_ORDER, SLOT_SHORT, TYPE_LABEL, type AdType, type SlotCatalog, type SlotId, type SlotOffer } from "@/lib/ad-slots";
import { cancelCampaignAction, slotCampaignAction, uploadCreativeAction, type AdsOverview } from "@/app/mon-espace/publicite/actions";

const n = (v: number) => Math.round(v).toLocaleString("fr-FR");
const d = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
const ctr = (clicks: number, views: number) => (views ? `${((clicks / views) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : "—");
const MAX_BYTES = 3 * 1024 * 1024;

const readFile = (f: File) => new Promise<string>((ok, ko) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result));
  r.onerror = () => ko(new Error("Lecture impossible"));
  r.readAsDataURL(f);
});

/** Devis instantané (même règle que l'API, qui recalcule au moment de l'achat). */
export function slotQuote(s: SlotOffer, launchPct: number, billing: "month" | "cpm" | "send", months: number, units: number, zones: number) {
  const z = s.perZone ? Math.max(1, zones) : 1;
  const b = s.perSend ? "send" : billing === "cpm" && s.cpm ? "cpm" : "month";
  const gross = b === "month" ? s.month * months * z : b === "cpm" ? s.cpm * units : s.month * units;
  return { billing: b, gross, price: Math.round(gross * (1 - launchPct / 100)), quota: b === "month" ? 0 : b === "cpm" ? units * 1000 : units * s.emailsPerSend, days: b === "month" ? months * 30 : b === "cpm" ? 90 : 30 };
}

/** Envoi d'une image : contrôle et recadrage au format exact par le serveur, aperçu à l'échelle. */
export function CreativeInput({ slot, variant, value, onChange, upload }: {
  slot: SlotOffer; variant: "main" | "mobile"; value: string; onChange: (url: string) => void;
  upload?: (image: string, slot: string, variant: "main" | "mobile") => Promise<{ ok: boolean; error?: string; url?: string; note?: string | null }>;
}) {
  const f = variant === "mobile" ? slot.formats.mobile! : slot.formats.main;
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="text-sm">
      <p className="font-semibold">{variant === "mobile" ? "Image mobile" : "Image"} — {f.label} <span className="font-normal text-muted">(JPEG, PNG ou WebP, 3 Mo au plus, au moins {f.w} × {f.h} px)</span></p>
      <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" disabled={busy} onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > MAX_BYTES) { setInfo({ ok: false, text: `Image trop lourde : ${(file.size / 1048576).toFixed(1)} Mo (3 Mo au plus).` }); return; }
        setBusy(true); setInfo(null);
        try {
          const r = await (upload ?? uploadCreativeAction)(await readFile(file), slot.id, variant);
          if (!r.ok || !r.url) setInfo({ ok: false, text: r.error ?? "Image refusée." });
          else { onChange(r.url); setInfo({ ok: true, text: r.note ?? `Image au bon format (${f.w} × ${f.h}).` }); }
        } catch { setInfo({ ok: false, text: "Envoi impossible, réessayez." }); }
        setBusy(false);
      }} />
      {busy ? <p className="mt-1 text-xs text-muted">Contrôle et recadrage en cours…</p> : null}
      {info ? <p className={"mt-1 text-xs " + (info.ok ? "text-emerald-700" : "text-red-700")}>{info.text}</p> : null}
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Aperçu" width={f.w} height={f.h} className="mt-2 h-auto max-w-full rounded-md ring-1 ring-slate-200" style={{ width: Math.min(f.w, 600) }} />
      ) : (
        <div className="mt-2 flex max-w-full items-center justify-center rounded-md border border-dashed border-slate-300 text-xs text-muted" style={{ width: Math.min(f.w, 600), aspectRatio: `${f.w} / ${f.h}` }}>{f.w} × {f.h}</div>
      )}
    </div>
  );
}

/** Mini-courbe des affichages par jour (14 derniers jours). */
function Spark({ stats }: { stats: { day: string; views: number }[] }) {
  const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10));
  const by = new Map<string, number>();
  for (const s of stats) by.set(s.day, (by.get(s.day) ?? 0) + s.views);
  const max = Math.max(1, ...days.map((x) => by.get(x) ?? 0));
  return (
    <div className="flex h-6 items-end gap-px" aria-label="Affichages des 14 derniers jours">
      {days.map((x) => <span key={x} title={`${x} : ${by.get(x) ?? 0} affichages`} className="w-1.5 rounded-sm bg-brand-800/70" style={{ height: `${Math.max(6, ((by.get(x) ?? 0) / max) * 100)}%` }} />)}
    </div>
  );
}

/** Onglet « Emplacements » de l'espace annonceur. */
export function AdSlotsTab({ data, zones, catalog }: { data: AdsOverview; zones: AdZone[]; catalog: SlotCatalog }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const offers = SLOT_ORDER.map((id) => catalog.slots.find((s) => s.id === id)).filter((s): s is SlotOffer => !!s && s.enabled);
  const [slotId, setSlotId] = useState<SlotId | "">("");
  const slot = offers.find((s) => s.id === slotId) ?? null;
  const launch = catalog.launch?.pct ?? 0;
  const [f, setF] = useState({ title: "", imageUrl: "", imageMobileUrl: "", ctaLabel: "Découvrir", ctaUrl: "", zones: [] as string[], types: [] as AdType[], billing: "month" as "month" | "cpm" | "send", months: 1, units: 10 });
  const q = slot ? slotQuote(slot, launch, f.billing, f.months, f.units, f.zones.length) : null;
  const short = q ? q.price > data.balance : false;
  const mine = useMemo(() => data.campaigns.filter((c) => c.placements.some((p) => (SLOT_ORDER as string[]).includes(p))), [data.campaigns]);

  const choose = (s: SlotOffer) => {
    setSlotId(s.id);
    setF((x) => ({ ...x, imageUrl: "", imageMobileUrl: "", billing: s.perSend ? "send" : "month", units: s.perSend ? 1 : 10 }));
    setMsg(null);
  };
  const submit = () => {
    if (!slot || !q) return;
    if (!window.confirm(`Acheter « ${slot.label} » pour ${n(q.price)} crédits ?`)) return;
    start(async () => {
      setMsg(null);
      const r = await slotCampaignAction({ slot: slot.id, title: f.title, imageUrl: f.imageUrl, imageMobileUrl: f.imageMobileUrl || undefined, ctaLabel: f.ctaLabel, ctaUrl: f.ctaUrl, zones: f.zones, types: f.types, billing: q.billing as "month" | "cpm" | "send", months: f.months, units: f.units });
      setMsg(r.ok ? { ok: true, text: r.message ?? "C’est fait." } : { ok: false, text: r.error ?? "Achat impossible." });
      if (r.ok) { setSlotId(""); router.refresh(); }
    });
  };

  return (
    <div className="space-y-5">
      {launch ? <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">Remise de lancement : −{launch} %{catalog.launch?.until ? ` jusqu’au ${d(catalog.launch.until)}` : ""}.</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {offers.map((s) => (
          <button key={s.id} type="button" onClick={() => choose(s)}
            className={"rounded-2xl bg-white p-4 text-left shadow-card ring-2 transition " + (slotId === s.id ? "ring-accent-600" : "ring-transparent hover:ring-slate-200")}>
            <p className="font-display font-bold text-ink">{s.label}</p>
            <p className="mt-0.5 text-xs text-muted">{s.where}</p>
            <p className="mt-2 text-xs text-slate-700">{s.formats.main.label}{s.formats.mobile ? ` · ${s.formats.mobile.label}` : ""} · {s.max === 1 ? "1 annonceur" : `${s.max} en rotation`}</p>
            <p className="mt-2 text-sm">
              {launch ? <span className="mr-1 text-muted line-through">{n(s.month)}</span> : null}
              <span className="font-display text-lg font-extrabold text-ink">{n(s.monthNet)}</span> crédits {s.perSend ? "par envoi" : s.perZone ? "/ mois / zone" : "/ mois"}
            </p>
            {s.cpm && !s.perSend ? <p className="text-xs text-muted">ou {n(s.cpmNet)} crédits les 1 000 affichages</p> : null}
          </button>
        ))}
      </div>

      {slot && q ? (
        <form className="grid gap-4 rounded-2xl bg-white p-5 shadow-card lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="space-y-4 lg:col-span-2">
            <CreativeInput slot={slot} variant="main" value={f.imageUrl} onChange={(url) => setF({ ...f, imageUrl: url })} />
            {slot.formats.mobile ? <CreativeInput slot={slot} variant="mobile" value={f.imageMobileUrl} onChange={(url) => setF({ ...f, imageMobileUrl: url })} /> : null}
          </div>
          <label className="block text-sm font-semibold">Nom de la publicité (texte alternatif)<input className="input mt-1" required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex. Meubles en promotion à Cocody" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">Bouton<input className="input mt-1" maxLength={30} value={f.ctaLabel} onChange={(e) => setF({ ...f, ctaLabel: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Lien de destination<input className="input mt-1" required value={f.ctaUrl} onChange={(e) => setF({ ...f, ctaUrl: e.target.value })} placeholder="https://… ou /prestataires/…" /></label>
          </div>
          <label className="block text-sm font-semibold">Zones {slot.perZone ? <span className="text-red-700">(au moins une : prix par zone)</span> : <span className="font-normal text-muted">(facultatif : vide = partout)</span>}
            <select multiple className="input mt-1 h-28" value={f.zones} onChange={(e) => setF({ ...f, zones: [...e.target.selectedOptions].map((o) => o.value) })}>
              {zones.map((z) => <option key={z.zone} value={z.zone}>{z.label}{z.kind === "city" ? " (ville)" : ""}</option>)}
            </select>
          </label>
          <fieldset className="text-sm">
            <legend className="font-semibold">Type d’annonces <span className="font-normal text-muted">(vide = toutes)</span></legend>
            {(Object.keys(TYPE_LABEL) as AdType[]).map((t) => (
              <label key={t} className="mt-1 flex items-center gap-2"><input type="checkbox" checked={f.types.includes(t)} onChange={(e) => setF({ ...f, types: e.target.checked ? [...f.types, t] : f.types.filter((x) => x !== t) })} /> {TYPE_LABEL[t]}</label>
            ))}
          </fieldset>
          <fieldset className="text-sm lg:col-span-2">
            <legend className="font-semibold">Formule</legend>
            {slot.perSend ? (
              <label className="mt-1 flex flex-wrap items-center gap-2">Nombre d’envois
                <input className="input w-24" type="number" min={1} max={100} value={f.units} onChange={(e) => setF({ ...f, units: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} />
                <span className="text-muted">1 envoi = {n(slot.emailsPerSend)} e-mails d’alerte (30 jours au plus).</span>
              </label>
            ) : (
              <div className="mt-1 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2"><input type="radio" checked={f.billing === "month"} onChange={() => setF({ ...f, billing: "month" })} /> Au mois
                  <input className="input w-20" type="number" min={1} max={12} value={f.months} onChange={(e) => setF({ ...f, billing: "month", months: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} /> mois</label>
                {slot.cpm ? (
                  <label className="flex items-center gap-2"><input type="radio" checked={f.billing === "cpm"} onChange={() => setF({ ...f, billing: "cpm" })} /> Au volume
                    <input className="input w-24" type="number" min={1} max={1000} value={f.units} onChange={(e) => setF({ ...f, billing: "cpm", units: Math.max(1, Math.min(1000, Number(e.target.value) || 1)) })} /> × 1 000 affichages</label>
                ) : null}
              </div>
            )}
          </fieldset>
          <div className="lg:col-span-2">
            <p className="text-sm text-slate-700">
              {launch ? <span className="mr-2 text-muted line-through">{n(q.gross)}</span> : null}
              <strong className="font-display text-xl text-ink">{n(q.price)} crédits</strong>
              {" · "}{q.billing === "month" ? `${f.months * 30} jours à partir de la validation` : `${n(q.quota)} ${q.billing === "send" ? "e-mails" : "affichages"}, ${q.days} jours au plus (le reste non servi vous est rendu)`}
            </p>
            <p className="mt-1 text-xs text-muted">{catalog.review ? "Validée par l’équipe Moboo avant diffusion : crédits rendus en cas de refus. " : ""}Arrêt automatique en fin de période. Affichages et clics visibles ci-dessous, par jour.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button disabled={pending || !f.imageUrl || short || (slot.perZone && !f.zones.length)} className="rounded-full bg-accent-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-accent-700 disabled:opacity-50">Acheter l’emplacement · {n(q.price)} crédits</button>
              {short ? <span className="text-sm text-red-700">Solde insuffisant : rechargez vos crédits ci-dessus.</span> : !f.imageUrl ? <span className="text-sm text-muted">Envoyez d’abord l’image.</span> : null}
            </div>
          </div>
        </form>
      ) : <p className="text-sm text-muted">Choisissez un emplacement pour préparer votre publicité.</p>}

      {msg ? <p className={"rounded-xl px-4 py-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}

      {mine.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[46rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Publicité</th><th className="px-2 py-3">État</th><th className="px-2 py-3">Période</th><th className="px-2 py-3">14 jours</th><th className="px-2 py-3 text-right">Affichages</th><th className="px-2 py-3 text-right">Clics</th><th className="px-2 py-3 text-right">Taux</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {mine.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-ink">{c.title}</p>
                    <p className="text-xs text-muted">{c.placements.map((p) => SLOT_SHORT[p] ?? p).join(" + ")}{c.targetZones.length ? ` · ${c.targetZones.map((z) => zones.find((x) => x.zone === z)?.label ?? z).join(", ")}` : " · partout"}{c.targetTypes?.length ? ` · ${c.targetTypes.map((t) => TYPE_LABEL[t as AdType] ?? t).join(", ")}` : ""}{c.soldBy ? " · via votre account manager" : ""}</p>
                  </td>
                  <td className="px-2 py-2.5">{c.review === "pending" ? <span className="text-amber-700">En validation</span> : c.review === "rejected" ? <span className="text-red-700">Refusée{c.reviewNote ? ` : ${c.reviewNote}` : ""}</span> : c.active && c.endsAt && new Date(c.endsAt) > new Date() ? <span className="font-semibold text-emerald-700">En ligne</span> : <span className="text-muted">Terminée{c.refunded ? ` · ${n(c.refunded)} crédits rendus` : ""}</span>}</td>
                  <td className="px-2 py-2.5 text-xs">{c.startsAt ? `${d(c.startsAt)} → ${d(c.endsAt)}` : `${c.days} jours après validation`}{c.quota ? <><br />{n(c.served ?? 0)} / {n(c.quota)}</> : null}</td>
                  <td className="px-2 py-2.5"><Spark stats={c.stats ?? []} /></td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{n(c.views)}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{n(c.clicks)}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{ctr(c.clicks, c.views)}</td>
                  <td className="px-4 py-2.5 text-right">{c.review === "pending" ? <button type="button" disabled={pending} onClick={() => {
                    if (!window.confirm("Annuler cette publicité ? Les crédits vous seront rendus.")) return;
                    start(async () => { const r = await cancelCampaignAction(c.id); setMsg(r.ok ? { ok: true, text: "Publicité annulée, crédits rendus." } : { ok: false, text: r.error ?? "Impossible." }); if (r.ok) router.refresh(); });
                  }} className="text-xs font-semibold text-red-700 hover:underline">Annuler</button> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
