import { getReleves } from "./actions";
import { RelevesView } from "./view";

export const dynamic = "force-dynamic";

/** Intelligence immobilière → Relevés du marché : collectes périodiques d'annonces d'autres sites, rappel et demandes. */
export default async function RelevesPage() {
  return <RelevesView data={await getReleves()} />;
}
