import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { API_URL } from "@/lib/api";
import type { AmbassadorCard } from "@/lib/ambassador";
import { AmbassadorInvite } from "@/components/ambassador-invite";
import { VisitRecorder } from "@/components/ambassador-visit";

export const dynamic = "force-dynamic";

async function getCard(code: string): Promise<AmbassadorCard | null> {
  try {
    const r = await fetch(`${API_URL}/site/ambassadors/${encodeURIComponent(code)}`, { cache: "no-store", headers: { Accept: "application/json" } });
    return r.ok ? ((await r.json()) as AmbassadorCard) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const c = await getCard(params.code);
  return {
    title: c ? `${c.ambassador.name} vous invite sur Moboo.ci` : "Invitation Moboo.ci",
    description: "Agents immobiliers et agences : publiez vos biens sur Moboo.ci et recevez les demandes des clients.",
    robots: { index: false, follow: false },
  };
}

/** Page d'invitation d'un ambassadeur : moboo.ci/ambassadeur/<code>. */
export default async function AmbassadorInvitePage({ params, searchParams }: { params: { code: string }; searchParams: { src?: string } }) {
  const c = await getCard(params.code);
  if (!c) notFound();
  return (
    <AmbassadorInvite c={c}>
      <VisitRecorder code={c.code} src={searchParams.src ?? null} />
    </AmbassadorInvite>
  );
}
