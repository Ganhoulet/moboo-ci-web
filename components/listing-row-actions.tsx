"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteListingAction, duplicateListingAction, featureListingAction, payListingAction, setListingStatusAction } from "@/app/mon-espace/actions";
import { ClosedDialog } from "@/components/closed-dialog";
import { SiteIcon } from "@/components/site-icon";

/** Menu « ⋯ » d'une annonce : modifier, voir, vendu/loué, masquer, dupliquer, supprimer. */
export function ListingRowActions({ id, title, status, transaction, featured, awaitingPayment, featuredPrice = 0, approved = true }: {
  id: string; title: string; status: string; transaction: "rent" | "sale"; featured?: boolean;
  /** Publication payante pas encore réglée. */
  awaitingPayment?: boolean;
  /** Prix TTC d'une mise en vedette à l'unité (0 : crédits de forfait uniquement). */
  featuredPrice?: number;
  /** Validée par l'équipe : seule une annonce réellement publiée peut être « louée / vendue ». */
  approved?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Avant de masquer ou supprimer : le bien est-il loué / vendu ? (sinon la réussite est perdue pour le profil)
  const [ask, setAsk] = useState<"hide" | "delete" | null>(null);
  const [closing, setClosing] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) { setAsk(null); return; }
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const run = (fn: () => Promise<void | { ok: boolean; error?: string; paymentUrl?: string | null }>) => {
    setOpen(false);
    start(async () => {
      const r = await fn();
      if (r && !r.ok && r.error) window.alert(r.error);
      if (r && r.ok && r.paymentUrl) window.location.href = r.paymentUrl;
    });
  };
  /** Vedette : crédit du forfait, sinon proposition d'achat à l'unité. */
  const feature = () => run(async () => {
    const r = await featureListingAction(id, true);
    if (r.ok || !featuredPrice) return r;
    if (!window.confirm(`Votre forfait n’a plus d’annonce sponsorisée disponible. Sponsoriser cette annonce pour ${featuredPrice.toLocaleString("fr-FR")} FCFA ?`)) return { ok: true };
    return featureListingAction(id, true, true);
  });
  /** Louée ou vendue : on demande qui a conclu. */
  const close = () => { setOpen(false); setClosing(true); };
  const word = transaction === "sale" ? "vendu" : "loué";
  const live = status === "ACTIVE" && !awaitingPayment && approved;
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-slate-50";

  return (
    <div ref={ref} className="relative flex shrink-0 items-center gap-1">
      <Link data-action="listing.edit" href={`/mon-espace/annonces/${id}`} className="hidden rounded-lg px-3 py-1.5 text-sm font-semibold text-brand-800 hover:bg-brand-50 sm:inline-flex">
        Modifier
      </Link>
      <button type="button" aria-label="Plus d'actions" onClick={() => setOpen((v) => !v)} disabled={pending}
        className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50">
        {pending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand-800" />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
        )}
      </button>
      {closing ? <ClosedDialog target={{ id, title, transaction }} onClose={() => setClosing(false)} /> : null}
      {open && ask ? (
        <div className="absolute right-0 top-10 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <p className="text-sm font-semibold text-ink">Ce bien est-il {word} ?</p>
          <p className="mt-1 text-xs text-muted">Si vous avez conclu l’affaire, elle s’ajoute à votre profil. Le bien n’est plus proposé aux clients.</p>
          <button data-action="deals.manage" type="button" onClick={close} className="mt-3 w-full rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white">Oui, il est {word}</button>
          <button type="button" onClick={() => run(() => (ask === "delete" ? deleteListingAction(id) : setListingStatusAction(id, "DISABLED")))}
            className={"mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold " + (ask === "delete" ? "text-red-600" : "text-ink")}>{ask === "delete" ? "Non, supprimer l’annonce" : "Non, masquer l’annonce"}</button>
          <button type="button" onClick={() => setOpen(false)} className="mt-1 w-full px-3 py-2 text-sm text-muted">Annuler</button>
        </div>
      ) : null}
      {open && !ask ? (
        <div className="absolute right-0 top-10 z-30 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          <Link data-action="listing.edit" href={`/mon-espace/annonces/${id}`} className={item + " sm:hidden"}><SiteIcon value="✏" size={16} className="mr-1 inline-block align-[-3px]" />Modifier</Link>
          {status === "ACTIVE" ? <Link href={`/annonce/${id}`} target="_blank" className={item}><SiteIcon value="👁" size={16} className="mr-1 inline-block align-[-3px]" />Voir sur le site</Link> : null}
          {status === "ACTIVE" ? <Link data-action="listing.colisting" href={`/mon-espace/collaborations?annonce=${id}`} className={item}><SiteIcon value="🤝" size={16} className="mr-1 inline-block align-[-3px]" />Proposer une collaboration</Link> : null}
          {status === "ACTIVE" ? (
            <>
              <button data-action="deals.manage" type="button" className={item} onClick={close}>
                <SiteIcon value="✅" size={16} className="mr-1 inline-block align-[-3px]" />{transaction === "sale" ? "Marquer vendu" : "Marquer loué"}
              </button>
              <button data-action="listing.status" type="button" className={item} onClick={() => (live ? setAsk("hide") : run(() => setListingStatusAction(id, "DISABLED")))}><SiteIcon value="🙈" size={16} className="mr-1 inline-block align-[-3px]" />Masquer du site</button>
              <button data-action="listing.feature" type="button" className={item} onClick={() => (featured ? run(() => featureListingAction(id, false)) : feature())}>{featured ? "☆ Arrêter la sponsorisation" : "⭐ Sponsoriser"}</button>
              <Link data-action="ads.boost" href={`/mon-espace/publicite?tab=boost&annonce=${id}`} className={item}><SiteIcon value="📣" size={16} className="mr-1 inline-block align-[-3px]" />Booster par zone / vitrine</Link>
            </>
          ) : awaitingPayment ? (
            <button type="button" className={item} onClick={() => run(() => payListingAction(id))}><SiteIcon value="💳" size={16} className="mr-1 inline-block align-[-3px]" />Payer la publication</button>
          ) : (
            <button data-action="listing.status" type="button" className={item} onClick={() => run(() => setListingStatusAction(id, "ACTIVE"))}><SiteIcon value="🚀" size={16} className="mr-1 inline-block align-[-3px]" />Remettre en ligne</button>
          )}
          <button data-action="listing.duplicate" type="button" className={item} onClick={() => run(() => duplicateListingAction(id))}><SiteIcon value="📄" size={16} className="mr-1 inline-block align-[-3px]" />Dupliquer</button>
          <button data-action="listing.delete" type="button" className={item + " text-red-600"}
            onClick={() => { if (live) setAsk("delete"); else if (confirm("Supprimer cette annonce ? Elle sera retirée du site.")) run(() => deleteListingAction(id)); }}>
            <SiteIcon value="🗑" size={16} className="mr-1 inline-block align-[-3px]" />Supprimer
          </button>
        </div>
      ) : null}
    </div>
  );
}
