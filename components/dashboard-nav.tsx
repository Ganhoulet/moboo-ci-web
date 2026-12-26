"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { DashItem, DashKey } from "@/lib/accounts";

const sv = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;
const lj = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const DASH_ICONS: Record<DashKey, React.ReactNode> = {
  tableau: <svg {...sv}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
  annonces: <svg {...sv}><path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5" {...lj} /></svg>,
  nouvelle: <svg {...sv}><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" {...lj} /></svg>,
  statistiques: <svg {...sv}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...lj} /></svg>,
  demandes: <svg {...sv}><path d="M4 5h16v11H8l-4 4V5Z" {...lj} /><path d="M8 9h8M8 12h5" {...lj} /></svg>,
  bourse: <svg {...sv}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.3 2.9-6 6.5-6 1.4 0 2.7.4 3.8 1.1" {...lj} /><path d="M17 13v8M13 17h8" {...lj} /></svg>,
  reservations: <svg {...sv}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13" {...lj} /></svg>,
  messages: <svg {...sv}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z" {...lj} /><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2.6" {...lj} /></svg>,
  favoris: <svg {...sv}><path d="M12 20.5s-7-4.6-9.2-9.1C1.3 8 3 4.5 6.3 4.5c2 0 3.4 1.2 4.2 2.5.8-1.3 2.2-2.5 4.2-2.5 3.3 0 5 3.5 3.5 6.9C19 15.9 12 20.5 12 20.5Z" {...lj} /></svg>,
  recherches: <svg {...sv}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2M9 11h4M11 9v4" {...lj} /></svg>,
  forfait: <svg {...sv}><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6 15h4" {...lj} /></svg>,
  api: <svg {...sv}><path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" {...lj} /></svg>,
  publicite: <svg {...sv}><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" {...lj} /></svg>,
  factures: <svg {...sv}><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2ZM9 8h6M9 12h6M9 16h3" {...lj} /></svg>,
  verification: <svg {...sv}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" {...lj} /><path d="m9 12 2 2 4-4" {...lj} /></svg>,
  pagepro: <svg {...sv}><rect x="3" y="4" width="18" height="16" rx="3" {...lj} /><circle cx="9" cy="10" r="2.2" /><path d="M5.5 17c.6-2 2-3 3.5-3s2.9 1 3.5 3M14 9h4M14 13h4" {...lj} /></svg>,
  equipe: <svg {...sv}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.4-3 2.7-5 5.5-5s5.1 2 5.5 5" {...lj} /><circle cx="17" cy="9" r="2.4" /><path d="M15.5 14.2c2.6-.3 4.6 1.4 5 4.3" {...lj} /></svg>,
  realisations: <svg {...sv}><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" {...lj} /><path d="m9 14 2 2 4-4" {...lj} /></svg>,
  collaborations: <svg {...sv}><circle cx="8" cy="9" r="3" {...lj} /><circle cx="16" cy="9" r="3" {...lj} /><path d="M3 19c0-3 2.5-5 5-5s5 2 5 5M11 19c0-3 2.5-5 5-5s5 2 5 5" {...lj} /></svg>,
  avis: <svg {...sv}><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" {...lj} /></svg>,
  infos: <svg {...sv}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9Z" {...lj} /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" {...lj} /></svg>,
  // Même pictogramme que « Bourse des demandes » (inviter une personne).
  ambassadeur: <svg {...sv}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.3 2.9-6 6.5-6 1.4 0 2.7.4 3.8 1.1" {...lj} /><path d="M17 13v8M13 17h8" {...lj} /></svg>,
  profil: <svg {...sv}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-3.9 3.6-7 8-7s8 3.1 8 7" {...lj} /></svg>,
};

function isActive(pathname: string, href: string) {
  if (href === "/mon-espace") return pathname === href || pathname === "/mon-espace/tableau";
  if (href === "/annonceurs/espace") return pathname === href;
  if (href === "/mon-espace/annonces") return pathname === "/mon-espace/annonces" || /^\/mon-espace\/annonces\/(?!nouvelle)/.test(pathname);
  return pathname === href || pathname.startsWith(href + "/");
}

/** Menu vertical (desktop). */
export function DashboardSideNav({ items, badges }: { items: DashItem[]; badges?: Partial<Record<DashKey, number>> }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {items.map((it) => {
        const on = isActive(pathname, it.href);
        const n = badges?.[it.key];
        return (
          <Link key={it.key} href={it.href}
            className={"flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition " +
              (on ? "bg-brand-800 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-ink")}>
            <span className={on ? "text-white" : "text-slate-400"}>{DASH_ICONS[it.key]}</span>
            <span className="flex-1">{it.label}</span>
            {n ? <span className={"rounded-full px-2 py-0.5 text-[11px] font-bold " + (on ? "bg-white/20 text-white" : "bg-accent-600 text-white")}>{n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Menu de l'espace membre sur téléphone : un bouton « Menu » (rubrique en cours)
 * ouvre un panneau vertical depuis la gauche, avec le même contenu que la barre
 * latérale du bureau (children). Se referme au changement de page.
 */
export function DashboardDrawer({ items, badges, children, title = "Mon espace" }: { items: DashItem[]; badges?: Partial<Record<DashKey, number>>; children: React.ReactNode; title?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);
  const current = items.find((it) => isActive(pathname, it.href));
  const total = Object.values(badges ?? {}).reduce((s, n) => s + (n ?? 0), 0);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="espace-menu"
        className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-card lg:hidden">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand-800"><path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" /></svg>
        <span className="flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</span>
          <span className="flex items-center gap-2 font-semibold text-ink">
            {current ? <span className="text-slate-400">{DASH_ICONS[current.key]}</span> : null}
            {current?.label ?? "Menu"}
          </span>
        </span>
        {total ? <span className="rounded-full bg-accent-600 px-2 py-0.5 text-[11px] font-bold text-white">{total}</span> : null}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400"><path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className={"fixed inset-0 z-[60] lg:hidden " + (open ? "" : "pointer-events-none")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={"absolute inset-0 bg-slate-900/40 transition-opacity " + (open ? "opacity-100" : "opacity-0")} />
        <div id="espace-menu" role="dialog" aria-modal="true" aria-label="Menu de mon espace"
          className={"absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col bg-slate-50 shadow-xl transition-transform duration-200 " + (open ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
            <span className="font-display font-bold text-ink">{title}</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto p-4">{children}</div>
        </div>
      </div>
    </>
  );
}

/**
 * Téléphone : sur /mon-espace (onglet « Compte » du menu du bas), la page du compte s'affiche directement,
 * comme dans une application ; dans les rubriques, le bouton « Menu » habituel.
 */
export function PhoneAccount({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const welcome = useSearchParams().get("bienvenue");
  return pathname === "/mon-espace" && !welcome ? <>{children}</> : <div className="mb-5">{menu}</div>;
}

/** Rubriques de l'espace membre en liste, pour la page « Compte » du téléphone. */
export function AccountMenuList({ items, badges }: { items: DashItem[]; badges?: Partial<Record<DashKey, number>> }) {
  return (
    <nav aria-label="Mon espace" className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-card">
      {items.map((it) => {
        const n = badges?.[it.key];
        return (
          <Link key={it.key} href={it.key === "tableau" ? "/mon-espace/tableau" : it.href} className="flex items-center gap-3 px-4 py-3.5 text-[15px] font-semibold text-ink active:bg-slate-50">
            <span className="text-brand-800">{DASH_ICONS[it.key]}</span>
            <span className="min-w-0 flex-1 truncate">{it.label}</span>
            {n ? <span className="rounded-full bg-accent-600 px-2 py-0.5 text-[11px] font-bold text-white">{n}</span> : null}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-slate-400" aria-hidden="true"><path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        );
      })}
    </nav>
  );
}

/** Onglets défilants (mobile). */
export function DashboardTabs({ items, badges }: { items: DashItem[]; badges?: Partial<Record<DashKey, number>> }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden [&::-webkit-scrollbar]:hidden">
      {items.map((it) => {
        const on = isActive(pathname, it.href);
        const n = badges?.[it.key];
        return (
          <Link key={it.key} href={it.href}
            className={"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition " +
              (on ? "border-brand-800 bg-brand-800 text-white" : "border-slate-200 bg-white text-slate-600")}>
            <span className={on ? "text-white" : "text-slate-400"}>{DASH_ICONS[it.key]}</span>
            {it.label}
            {n ? <span className="rounded-full bg-accent-600 px-1.5 text-[10px] font-bold text-white">{n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
