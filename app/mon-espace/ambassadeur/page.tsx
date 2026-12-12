import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { SITE_URL } from "@/lib/structured-data";
import { getMyAmbassador } from "@/app/ambassadeur/actions";
import { AmbassadorSpace } from "@/components/ambassador-space";
import { authedFetch } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/** Mon espace › Ambassadeur : mon lien d'invitation, mes filleuls, mes récompenses (ou qui m'a invité). */
export default async function MyAmbassadorPage() {
  if (!getSession()) redirect("/compte");
  const d = await getMyAmbassador();
  if (!d?.enabled) redirect("/mon-espace");
  const me = await authedFetch("/site/auth/me", { method: "GET" });
  const acc = me.ok ? me.data : {};
  const name = acc.companyName || [acc.firstName, acc.lastName].filter(Boolean).join(" ") || acc.username || "Un confrère";
  return <AmbassadorSpace d={d} name={name} base={SITE_URL} />;
}
