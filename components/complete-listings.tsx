"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { getMyListing, saveListingAction, uploadImageAction } from "@/app/mon-espace/actions";
import { fmtXOF } from "@/components/dashboard-ui";
import { compress } from "@/lib/compress-image";
import { hasPhone, type Gap } from "@/lib/listing-gaps";

export interface CompleteItem { id: string; title: string; transaction: "rent" | "sale"; price: number; photo: string | null; photoCount: number; gaps: Gap[] }

/** « Annonces à compléter » : une à la fois, seulement les champs qui manquent. */
export function CompleteListings({ items }: { items: CompleteItem[] }) {
  const [seen, setSeen] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const left = items.filter((l) => !seen.includes(l.id));
  const l = left[0];
  if (!l && !msg) return null;
  return (
    <section id="a-completer" data-action="listing.edit" className="mb-4 scroll-mt-24 rounded-2xl bg-white p-4 shadow-card sm:p-5">
      <h2 className="font-display text-lg font-bold text-ink">{l ? `${left.length} annonce${left.length > 1 ? "s" : ""} à compléter` : "C’est tout pour le moment"}</h2>
      {l ? <p className="mt-1 text-sm text-muted">Une annonce complète est plus facile à trouver, sur Moboo.ci comme sur Google.</p> : null}
      {msg ? <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{msg}</p> : null}
      {l ? <CompleteForm key={l.id} l={l} onSkip={() => { setMsg(""); setSeen((s) => [...s, l.id]); }} onSaved={(m) => { setMsg(m); setSeen((s) => [...s, l.id]); }} /> : null}
    </section>
  );
}

function CompleteForm({ l, onSkip, onSaved }: { l: CompleteItem; onSkip: () => void; onSaved: (m: string) => void }) {
  const gap = (k: Gap["key"]) => l.gaps.find((g) => g.key === k);
  const [price, setPrice] = useState("");
  const [text, setText] = useState("");
  const [place, setPlace] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const suggest = gap("price")?.suggest;
  const value = Number(price.replace(/\D/g, "")) || 0;
  const empty = !value && !text.trim() && !place.trim() && !files.length;

  const save = () => start(async () => {
    setError("");
    try {
      const data: Record<string, unknown> = {};
      if (value) data.price = value;
      if (text.trim()) data.description = text.trim();
      if (place.trim()) data.quartier = place.trim();
      if (files.length) {
        const full = await getMyListing(l.id);
        if (!full) { setError("Annonce introuvable : rechargez la page."); return; }
        const added: string[] = [];
        for (const f of files) {
          const r = await uploadImageAction(await compress(f), "annonce");
          if (!r.ok || !r.url) { setError(r.error ?? "Envoi de la photo impossible."); return; }
          added.push(r.url);
        }
        data.photos = [...(Array.isArray(full.photos) ? full.photos : []), ...added];
      }
      const r = await saveListingAction(l.id, data);
      if (!r.ok) { setError(r.error ?? "Enregistrement impossible. Réessayez."); return; }
      onSaved(r.moderation === "pending" ? `« ${l.title} » est enregistrée : l’équipe Moboo la relit avant de la remettre en ligne.` : `Merci ! « ${l.title} » est à jour.`);
    } catch {
      setError("Une photo n’a pas pu être lue. Essayez-en une autre.");
    }
  });

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <div className="flex items-center gap-3">
        {l.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.photo} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
        ) : <span className="h-12 w-16 shrink-0 rounded-lg bg-slate-100" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{l.title}</p>
          <p className="text-xs text-muted">Prix affiché : {fmtXOF(l.price)}{l.transaction === "rent" ? " / mois" : ""}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-4">
        {gap("price") ? (
          <div>
            <label htmlFor={`prix-${l.id}`} className="text-sm font-semibold text-ink">Ce prix semble mal saisi. Quel est le bon prix, en FCFA ?</label>
            <input id={`prix-${l.id}`} className="input mt-1" inputMode="numeric" value={price} placeholder={l.transaction === "sale" ? "Ex. 25 000 000" : "Ex. 150 000"}
              onChange={(e) => { const n = e.target.value.replace(/\D/g, "").slice(0, 12); setPrice(n ? new Intl.NumberFormat("fr-FR").format(Number(n)) : ""); }} />
            {suggest && value !== suggest ? (
              <button type="button" onClick={() => setPrice(new Intl.NumberFormat("fr-FR").format(suggest))}
                className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-ink hover:bg-slate-50">C’est {fmtXOF(suggest)}</button>
            ) : null}
          </div>
        ) : null}
        {gap("place") ? (
          <div>
            <label htmlFor={`lieu-${l.id}`} className="text-sm font-semibold text-ink">Quartier</label>
            <input id={`lieu-${l.id}`} className="input mt-1" value={place} maxLength={80} placeholder="Ex. Riviera Faya, Angré 8e tranche" onChange={(e) => setPlace(e.target.value)} />
          </div>
        ) : null}
        {gap("description") ? (
          <div>
            <label htmlFor={`texte-${l.id}`} className="text-sm font-semibold text-ink">Décrivez le bien en 2 ou 3 phrases</label>
            <textarea id={`texte-${l.id}`} className="input mt-1" rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={l.transaction === "sale" ? "Surface, état, papiers disponibles, ce qu’il y a à proximité, ce qui plaît le plus…" : "Étage, état, eau et électricité, ce qu’il y a à proximité, conditions d’entrée…"} />
            {hasPhone(text) ? <p className="mt-1 text-xs font-semibold text-amber-800">Pas besoin de votre numéro ici : les boutons d’appel et WhatsApp le donnent déjà.</p> : null}
          </div>
        ) : null}
        {gap("photos") ? (
          <div>
            <label htmlFor={`photos-${l.id}`} className="text-sm font-semibold text-ink">Photos <span className="font-normal text-muted">({l.photoCount} pour l’instant, 5 ou plus de préférence)</span></label>
            <input id={`photos-${l.id}`} type="file" accept="image/*" multiple className="mt-1 block w-full text-sm text-slate-700" onChange={(e) => setFiles([...(e.target.files ?? [])].slice(0, 10))} />
          </div>
        ) : null}
      </div>
      {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending || empty} onClick={save} className="flex-1 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:flex-none">{pending ? "Enregistrement…" : "Enregistrer"}</button>
        <button type="button" disabled={pending} onClick={onSkip} className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-50 sm:flex-none">Plus tard</button>
        <Link href={`/mon-espace/annonces/${l.id}`} className="w-full text-center text-sm font-semibold text-brand-800 hover:underline sm:w-auto sm:px-2">Tout modifier</Link>
      </div>
    </div>
  );
}
