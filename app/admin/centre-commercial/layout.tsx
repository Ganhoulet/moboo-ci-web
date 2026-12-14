import Link from "next/link";
import { CommercialTabs } from "@/components/backoffice/commercial-tabs";

/** Centre commercial : WhatsApp, e-mail et SMS au même endroit. */
export default function CommercialLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Centre commercial</h1>
          <p className="max-w-3xl text-sm text-muted">WhatsApp, e-mail et SMS réunis : campagnes, relances, réception et coût des messages.</p>
        </div>
        <Link href="/admin/centre-marketing/campagnes/nouvelle" className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Nouvelle campagne</Link>
      </div>
      <CommercialTabs />
      {children}
    </div>
  );
}
