import { getPlateformes } from "./actions";
import { PlateformesView } from "./view";

export const dynamic = "force-dynamic";

/** Intelligence immobilière → Autres plateformes du marché : collecte lente, réglages, sources, import manuel et historique. */
export default async function PlateformesPage() {
  return <PlateformesView data={await getPlateformes()} />;
}
