"use client";

import { useState } from "react";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { toggleAccountFavoriteAction } from "@/app/mon-espace/actions";
import type { Property } from "@/lib/property";
import { beacon, listingUuid } from "@/lib/beacon";
import { shareUrlOf } from "@/lib/listing-url";

/** Boutons « Partager » et « Enregistrer » en tête de fiche (barre du haut de l'appli). */
export function DetailActions({ property, printHref }: { property: Property; printHref?: string }) {
  const favorites = useFavorites();
  const saved = favorites.some((f) => f.id === property.id);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = shareUrlOf(window.location.href, property.title, property.shareSlug);
    const data = { title: property.title, text: `${property.title} — Moboo.ci`, url };
    const lid = listingUuid(property.id);
    if (lid) beacon({ kind: "share", listingId: lid });
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* partage annulé par l'utilisateur */
    }
  }

  const btn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink underline-offset-2 transition hover:bg-slate-100 hover:underline";

  return (
    <div className="flex items-center gap-1">
      {printHref ? (
        <a href={printHref} className={btn} target="_blank" rel="noopener">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" /><rect x="6" y="14" width="12" height="7" /></svg>
          Imprimer
        </a>
      ) : null}
      <button type="button" onClick={share} className={btn}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {copied ? "Lien copié" : "Partager"}
      </button>
      <button
        type="button"
        className={btn + " hidden sm:inline-flex"}
        onClick={() => {
          const text = `${property.title} — ${window.location.href}`;
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
        }}
      >
        WhatsApp
      </button>
      <button type="button" onClick={() => { const on = toggleFavorite(property); void toggleAccountFavoriteAction(property, on).catch(() => {}); }} aria-pressed={saved} className={btn}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"
          className={saved ? "text-accent-600" : ""}>
          <path d="M12 20.5s-7-4.6-9.2-9.1C1.3 8 3 4.5 6.3 4.5c2 0 3.4 1.2 4.2 2.5.8-1.3 2.2-2.5 4.2-2.5 3.3 0 5 3.5 3.5 6.9C19 15.9 12 20.5 12 20.5Z" strokeLinejoin="round" />
        </svg>
        {saved ? "Enregistré" : "Enregistrer"}
      </button>
    </div>
  );
}

/** Description repliée au-delà de quelques lignes, avec « Lire la suite ». */
/**
 * Description longue repliée. `words` (réglage « Extrait automatique ») : coupe
 * après ce nombre de mots ; 0 = description entière ; absent = 6 lignes.
 */
export function ReadMore({ text, lines = 6, words, label = "Lire la suite" }: { text: string; lines?: number; words?: number; label?: string }) {
  const [open, setOpen] = useState(false);
  if (words !== undefined) {
    const all = text.split(/(\s+)/);
    const count = all.filter((w) => w.trim()).length;
    const cut = words > 0 && count > words;
    let shown = text;
    if (cut && !open) {
      let n = 0; let i = 0;
      for (; i < all.length && n < words; i++) if (all[i].trim()) n++;
      shown = all.slice(0, i).join("").trimEnd() + "…";
    }
    return (
      <div>
        <p className="whitespace-pre-line text-slate-600">{shown}</p>
        {cut ? (
          <button type="button" onClick={() => setOpen((v) => !v)} className="mt-2 text-sm font-semibold text-ink underline underline-offset-2">
            {open ? "Réduire" : label}
          </button>
        ) : null}
      </div>
    );
  }
  const long = text.length > 420 || text.split("\n").length > lines;
  return (
    <div>
      <p
        className="whitespace-pre-line text-slate-600"
        style={!open && long ? { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" } : undefined}
      >
        {text}
      </p>
      {long ? (
        <button type="button" onClick={() => setOpen((v) => !v)} className="mt-2 text-sm font-semibold text-ink underline underline-offset-2">
          {open ? "Réduire" : "Lire la suite"}
        </button>
      ) : null}
    </div>
  );
}
