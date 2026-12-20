import { getContenu } from "./actions";
import { ContenuView } from "./view";

export const dynamic = "force-dynamic";

/** Intelligence immobilière → Contenu de « Mon marché » (application Moboo Pro). */
export default async function ContenuPage() {
  return <ContenuView data={await getContenu()} />;
}
