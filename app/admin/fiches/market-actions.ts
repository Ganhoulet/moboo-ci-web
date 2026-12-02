"use server";

import { API_URL } from "@/lib/api";
import { authedFetch } from "@/lib/server-api";
import { slugify } from "@/lib/slug";
import { TYPE_LABEL } from "@/lib/stays";
import { formatAmount } from "@/lib/fiches/fiche";
import type { DataBlock, DataRow } from "@/lib/fiches/market";
import type { Intelligence } from "@/app/admin/intelligence/types";

/**
 * Chiffres du marché pour les pages du magazine : prix publics Moboo.ci
 * (/site/prices, indice des meublés) et, pour l'évolution, les quartiers et les
 * terrains, Intelligence immobilière (back-office). Ce qui manque reste vide et
 * se complète à la main.
 */

interface Stat { median: number; p25: number; p75: number; count: number }
interface Side { overall: Stat | null; segments: (Stat & { segment: string; label: string })[]; trend: { since: string; median: number; changePct: number } | null }
interface CommunePrices { commune: string | null; zone: string; rent: Side | null; sale: Side | null; minSample: number }
interface NightStats { count: number; median: number; p25: number; p75: number }
interface StayRow { slug: string; name: string; residences: number; night: NightStats | null; byType: Record<string, NightStats> }

async function get<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${API_URL}${path}`, { next: { revalidate: 1800 }, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

const money = (n: number | null | undefined, unit = "") => (n == null || !n ? "—" : n >= 10_000_000 ? `${(n / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M FCFA${unit}` : `${formatAmount(n)} FCFA${unit}`);
const range = (s: { p25: number; p75: number } | null | undefined) => (s && s.p25 && s.p75 && s.p25 !== s.p75 ? `${formatAmount(s.p25)} – ${formatAmount(s.p75)}` : "");
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;
const month = () => new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Abidjan" });

export interface MarketResult { blocks: DataBlock[]; missing: string[] }

/** Remplit (ou rafraîchit) les sections avec les chiffres de la zone ; titres et réglages gardés. */
export async function loadMarketAction(zone: string, blocks: DataBlock[]): Promise<MarketResult> {
  const slug = slugify(zone);
  const kinds = new Set(blocks.map((b) => b.kind));
  const [cp, list, stays, intel] = await Promise.all([
    get<CommunePrices>(`/site/prices/${encodeURIComponent(slug)}`),
    kinds.has("compare") ? get<{ items: { commune: string; slug: string; rent: Stat | null }[] }>("/site/prices") : Promise.resolve(null),
    kinds.has("nightly") || kinds.has("invest") || kinds.has("kpis") ? get<{ communes: StayRow[] }>("/site/stays/price-index/all") : Promise.resolve(null),
    kinds.has("trend") || kinds.has("quartiers") || kinds.has("land")
      ? authedFetch(`/site/admin/intelligence?commune=${encodeURIComponent(zone)}`, { method: "GET", cache: "no-store" }).then((r) => (r.ok ? (r.data as Intelligence) : null)).catch(() => null)
      : Promise.resolve(null),
  ]);
  const stay = stays?.communes.find((c) => c.slug === slug || slugify(c.name) === slug) ?? null;
  const min = cp?.minSample ?? 3;
  const missing: string[] = [];
  const src = `Source : annonces publiées sur Moboo.ci, ${month()}.`;

  const rowsFor = (b: DataBlock): { rows: DataRow[]; source: string } | null => {
    switch (b.kind) {
      case "kpis": {
        const r: DataRow[] = [];
        if (cp?.rent?.overall) r.push({ label: "Loyer médian par mois", value: money(cp.rent.overall.median), range: range(cp.rent.overall), note: plural(cp.rent.overall.count, "annonce") });
        if (cp?.sale?.overall) r.push({ label: "Prix de vente médian", value: money(cp.sale.overall.median), range: range(cp.sale.overall), note: plural(cp.sale.overall.count, "annonce") });
        if (stay?.night) r.push({ label: "Meublé : prix médian à la nuit", value: money(stay.night.median), range: range(stay.night), note: plural(stay.residences, "résidence") });
        if (cp?.rent?.trend) r.push({ label: `Loyers depuis ${cp.rent.trend.since}`, value: `${cp.rent.trend.changePct > 0 ? "+" : ""}${String(cp.rent.trend.changePct).replace(".", ",")} %`, range: "", note: "évolution du loyer médian" });
        return r.length ? { rows: r, source: src } : null;
      }
      case "rentTypes":
      case "saleTypes": {
        const side = b.kind === "rentTypes" ? cp?.rent : cp?.sale;
        const r = (side?.segments ?? []).filter((x) => x.count >= min).sort((a, c) => a.median - c.median)
          .map((x) => ({ label: x.label, value: money(x.median), range: range(x), note: plural(x.count, "annonce") }));
        return r.length ? { rows: r, source: src } : null;
      }
      case "compare": {
        // Une ligne par commune (la liste peut citer deux fois la même commune, dans deux villes) : la mieux fournie.
        const best = new Map<string, { commune: string; slug: string; rent: Stat | null }>();
        for (const x of list?.items ?? []) if (x.rent && x.rent.count >= min) { const k = slugify(x.commune); const o = best.get(k); if (!o || o.rent!.count < x.rent.count) best.set(k, x); }
        const items = [...best.values()].sort((a, c) => c.rent!.median - a.rent!.median);
        const top = items.slice(0, 10);
        const me = items.find((x) => x.slug === slug);
        if (me && !top.includes(me)) top.push(me);
        const r = top.map((x) => ({ label: x.commune, value: money(x.rent!.median), range: "", note: plural(x.rent!.count, "annonce"), hl: x.slug === slug }));
        return r.length ? { rows: r, source: src } : null;
      }
      case "nightly": {
        if (!stay?.night) return null;
        const r: DataRow[] = Object.entries(stay.byType ?? {}).filter(([, s]) => s.count >= 2).sort((a, c) => a[1].median - c[1].median)
          .map(([k, s]) => ({ label: TYPE_LABEL[k] ?? k, value: money(s.median, " / nuit"), range: range(s), note: plural(s.count, "logement") }));
        r.push({ label: "Tous les meublés", value: money(stay.night.median, " / nuit"), range: range(stay.night), note: plural(stay.night.count, "logement"), hl: true });
        return { rows: r, source: "Source : prix affichés par les hôtes des résidences meublées sur Moboo.ci." };
      }
      case "invest": {
        const night = stay?.byType?.STUDIO?.median ?? stay?.night?.median;
        if (!night) return null;
        const occ = Math.min(100, Math.max(10, b.param ?? 50));
        const nights = Math.round((30 * occ) / 100);
        const revenue = night * nights;
        const studioRent = cp?.rent?.segments.find((x) => x.segment === "studio")?.median ?? null;
        const r: DataRow[] = [
          { label: "Prix médian d’un studio meublé", value: money(night, " / nuit"), range: "", note: "" },
          { label: `Nuits louées par mois (occupation ${occ} %)`, value: `${nights} nuits`, range: "", note: "" },
          { label: "Revenu brut estimé par mois", value: money(revenue), range: "", note: "avant ménage, électricité, commission", hl: true },
        ];
        if (studioRent) {
          r.push({ label: "Loyer d’un studio non meublé", value: money(studioRent, " / mois"), range: "", note: "location classique" });
          r.push({ label: "Écart en faveur du meublé", value: `${revenue - studioRent >= 0 ? "+" : "−"} ${money(Math.abs(revenue - studioRent))}`, range: "", note: "par mois, avant charges" });
        }
        return { rows: r, source: "Estimation Moboo.ci à partir des prix publiés ; le taux d’occupation est une hypothèse." };
      }
      case "trend": {
        const t = (intel?.tendance ?? []).filter((x) => x.loyerMedian || x.venteMedian).slice(-6);
        if (t.length) {
          return {
            rows: t.map((x) => ({ label: new Date(`${x.month}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }), value: money(x.loyerMedian), range: x.venteMedian ? `vente ${money(x.venteMedian)}` : "", note: plural(x.nouvelles, "nouvelle annonce") })),
            source: "Source : Intelligence immobilière Moboo.ci (médianes mensuelles).",
          };
        }
        if (cp?.rent?.trend) return { rows: [{ label: `Loyer médian depuis ${cp.rent.trend.since}`, value: `${cp.rent.trend.changePct > 0 ? "+" : ""}${String(cp.rent.trend.changePct).replace(".", ",")} %`, range: `aujourd’hui ${money(cp.rent.overall?.median)}`, note: "" }], source: src };
        return null;
      }
      case "quartiers": {
        const z = intel?.zones.find((x) => slugify(x.commune) === slug);
        const r = (z?.quartiers ?? []).filter((x) => x.rentMedian && x.rentCount >= min).sort((a, c) => (c.rentMedian ?? 0) - (a.rentMedian ?? 0)).slice(0, 12)
          .map((x) => ({ label: x.quartier, value: money(x.rentMedian), range: "", note: plural(x.rentCount, "annonce") }));
        return r.length ? { rows: r, source: "Source : Intelligence immobilière Moboo.ci." } : null;
      }
      case "land": {
        const r = (intel?.foncier ?? []).filter((x) => slugify(x.commune) === slug || slugify(x.ville) === slug).slice(0, 10)
          .map((x) => ({ label: [x.zone, x.usage].filter(Boolean).join(" · "), value: money(x.priceSqm, " / m²"), range: x.priceMin && x.priceMax ? `${formatAmount(x.priceMin)} – ${formatAmount(x.priceMax)}` : "", note: x.source }));
        return r.length ? { rows: r, source: "Source : relevés de prix au m² (Intelligence immobilière)." } : null;
      }
      default: return null;
    }
  };

  const out = blocks.map((b) => {
    if (b.kind === "text") return b;
    const r = rowsFor(b);
    if (!r) { missing.push(b.title); return b; }
    return { ...b, rows: r.rows, source: r.source };
  });
  return { blocks: out, missing };
}
