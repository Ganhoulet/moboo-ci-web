import Link from "next/link";
import { CampaignEditor } from "@/components/backoffice/campaign-editor";
import { getTemplates } from "../../../centre-commercial/actions";
import { listCampaigns, type Campaign } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewCampaign({ searchParams }: { searchParams: { canal?: string } }) {
  const [d, templates] = await Promise.all([listCampaigns(), getTemplates()]);
  const channel = (["email", "whatsapp", "sms", "push"].includes(searchParams.canal ?? "") ? searchParams.canal : "email") as Campaign["channel"];
  return (
    <div className="space-y-4">
      <Link href="/admin/centre-marketing/campagnes" className="text-sm font-semibold text-brand-800 hover:underline">← Campagnes ciblées</Link>
      <h1 className="font-display text-2xl font-extrabold text-ink">Nouvelle campagne</h1>
      <CampaignEditor variables={d?.variables ?? {}} templates={templates}
        initial={{ name: "", channel, audience: {}, subject: "", body: "", waTemplate: "", waLanguage: "fr", waVars: [], pushApp: "resi", link: "", waHeader: "", waButtons: [], listingIds: [] }} />
    </div>
  );
}
