import { getIntelligence } from "./actions";
import { getReleves } from "./releves/actions";
import { ReleveRappel } from "./releves/view";
import type { Filtre } from "./qs";
import { IntelligenceView } from "./view";

export const dynamic = "force-dynamic";

/** Back-office → Intelligence immobilière : la version avancée du « Marché en direct » de l'appli Moboo Pro. */
export default async function IntelligencePage({ searchParams }: { searchParams: Filtre }) {
  const f: Filtre = { commune: searchParams.commune || undefined, quartier: searchParams.quartier || undefined, type: searchParams.type || undefined, tx: searchParams.tx === "rent" || searchParams.tx === "sale" ? searchParams.tx : undefined, source: searchParams.source === "moboo" || searchParams.source === "externe" ? searchParams.source : undefined };
  const [r, releves] = await Promise.all([getIntelligence(f), getReleves()]);
  if (!r.ok) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">{r.error}</p>;
  return <div className="space-y-4"><ReleveRappel data={releves} /><IntelligenceView d={r.data} f={f} /></div>;
}
