"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BASE = "/admin/centre-commercial";
const TABS = [["", "Vue d’ensemble"], ["/conversations", "Conversations"], ["/whatsapp", "WhatsApp"], ["/email", "E-mail"], ["/sms", "SMS"], ["/automatisations", "Automatisations"], ["/journal", "Journal"], ["/budget", "Budget"]] as const;

/** Onglets du centre commercial (défilants sur téléphone). */
export function CommercialTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Centre commercial" className="-mx-3 flex gap-1 overflow-x-auto border-b border-slate-300 px-3 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      {TABS.map(([k, l]) => {
        const on = path === BASE + k;
        return <Link key={k} href={BASE + k} aria-current={on ? "page" : undefined} className={"shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold " + (on ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}>{l}</Link>;
      })}
    </nav>
  );
}
