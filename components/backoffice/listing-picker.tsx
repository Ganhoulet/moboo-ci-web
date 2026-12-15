"use client";

import { useEffect, useState } from "react";
import { searchListingsAction, type CampaignListing } from "@/app/admin/centre-marketing/campagnes/actions";

const KINDS: [string, string][] = [["", "Tous les biens"], ["rent", "Location"], ["sale", "Vente"], ["land", "Terrains"], ["furnished", "Meublés"], ["event", "Espaces"]];
const input = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm";

/** Biens mis en avant : recherche parmi les annonces en ligne, 10 au plus, dans l'ordre choisi. */
export function ListingPicker({ ids, chosen, onChange, whatsapp }: {
  ids: string[]; chosen: CampaignListing[]; onChange: (ids: string[]) => void; whatsapp: boolean;
}) {
  const [q, setQ] = useState({ q: "", kind: "", place: "" });
  const [found, setFound] = useState<CampaignListing[] | null>(null);
  const [known, setKnown] = useState<Record<string, CampaignListing>>({});
  useEffect(() => {
    const t = setTimeout(async () => {
      const r = await searchListingsAction(q);
      setFound(r);
      if (r) setKnown((k) => ({ ...k, ...Object.fromEntries(r.map((l) => [l.id, l])) }));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => { setKnown((k) => ({ ...k, ...Object.fromEntries(chosen.map((l) => [l.id, l])) })); }, [chosen]);
  const list = ids.map((id) => known[id]).filter(Boolean) as CampaignListing[];
  const move = (i: number, d: number) => { const n = [...ids]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); };
  const card = (l: CampaignListing) => (
    <>
      {l.photo ? <img src={l.photo} alt="" className="h-14 w-20 shrink-0 rounded object-cover" /> : <span className="grid h-14 w-20 shrink-0 place-items-center rounded bg-slate-100 text-[11px] text-muted">sans photo</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{l.title}</span>
        <span className="block truncate text-xs text-muted">{[l.kind, l.commune, l.price].filter(Boolean).join(" · ")}</span>
        {whatsapp && !l.photoOk ? <span className="block text-[11px] font-semibold text-amber-800">Photo refusée par WhatsApp (seuls le JPEG et le PNG passent) : ce bien sera sauté sur WhatsApp.</span> : null}
      </span>
    </>
  );
  return (
    <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div>
        <h2 className="font-display font-bold text-ink">Biens à mettre en avant <span className="text-sm font-normal text-muted">(facultatif)</span></h2>
        <p className="text-xs text-muted">Fiches avec photo dans l’e-mail, carrousel ou image sur WhatsApp. Le 1er bien remplit aussi les variables {"{{bien_titre}}"}, {"{{bien_prix}}"}, {"{{bien_lien}}"}.</p>
      </div>
      {list.length ? (
        <ol className="space-y-2">
          {list.map((l, i) => (
            <li key={l.id} className="flex items-center gap-3 rounded-md bg-brand-50 p-2 ring-1 ring-brand-200">
              <span className="w-5 text-center text-xs font-bold text-brand-800">{i + 1}</span>
              {card(l)}
              <span className="flex shrink-0 gap-1">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter" className="rounded px-2 py-1 text-sm ring-1 ring-slate-300 disabled:opacity-30">↑</button>
                <button type="button" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Descendre" className="rounded px-2 py-1 text-sm ring-1 ring-slate-300 disabled:opacity-30">↓</button>
                <button type="button" onClick={() => onChange(ids.filter((x) => x !== l.id))} className="rounded px-2 py-1 text-sm font-semibold text-red-700 ring-1 ring-slate-300">Retirer</button>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <input value={q.q} onChange={(e) => setQ({ ...q, q: e.target.value })} placeholder="Chercher : titre, quartier, référence…" className={input} aria-label="Chercher un bien" />
        <select value={q.kind} onChange={(e) => setQ({ ...q, kind: e.target.value })} className={input} aria-label="Type de bien">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input value={q.place} onChange={(e) => setQ({ ...q, place: e.target.value })} placeholder="Commune" className={input} aria-label="Commune" />
      </div>
      {found === null ? <p className="text-xs text-muted">Recherche…</p> : found.length ? (
        <ul className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
          {found.filter((l) => !ids.includes(l.id)).map((l) => (
            <li key={l.id}>
              <button type="button" disabled={ids.length >= 10} onClick={() => onChange([...ids, l.id])}
                className="flex w-full items-center gap-3 rounded-md p-2 text-left ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50">{card(l)}<span className="shrink-0 text-lg font-bold text-brand-700">+</span></button>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted">Aucun bien en ligne avec photo ne correspond.</p>}
      {ids.length >= 10 ? <p className="text-xs text-muted">10 biens au plus.</p> : null}
    </section>
  );
}
