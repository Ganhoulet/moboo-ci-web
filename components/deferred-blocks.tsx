import { Suspense } from "react";
import { ConversionSignals } from "@/components/conversion-signals";
import { ZonePartners } from "@/components/zone-partners";
import { getZonePartners } from "@/lib/ads";
import { getSignals, type SignalTarget } from "@/lib/signals";

/**
 * Blocs relus à chaque visite (jamais gardés en mémoire) : envoyés à la suite de la fiche,
 * pour que la photo, le prix et les contacts n'attendent pas ces lectures (0,5 à 1 s).
 */
type Signals = { type: SignalTarget; id: string; checkIn?: string; checkOut?: string; className?: string };

async function SignalsNow(p: Signals) {
  return <ConversionSignals {...p} initial={await getSignals(p.type, p.id, { checkIn: p.checkIn, checkOut: p.checkOut })} />;
}
export const LiveSignals = (p: Signals) => <Suspense fallback={null}><SignalsNow {...p} /></Suspense>;

/** `waText` : message WhatsApp pré-rempli (encodé) pour la zone trouvée. */
type Partners = { listingId: string; waText: (zone: string) => string };

async function PartnersNow({ listingId, waText }: Partners) {
  const { zone, items } = await getZonePartners(listingId);
  return zone ? <ZonePartners zone={zone} items={items} waText={waText(zone)} /> : null;
}
export const LivePartners = (p: Partners) => <Suspense fallback={null}><PartnersNow {...p} /></Suspense>;
