import { Inbox } from "@/components/backoffice/inbox";
import { getTemplates } from "../actions";
import { getConversation, getQuickReplies, getTeam, listConversations } from "./actions";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { filtre?: string; q?: string; c?: string } }) {
  const [list, team, quick, templates, conv] = await Promise.all([
    listConversations({ filter: searchParams.filtre, q: searchParams.q }),
    getTeam(), getQuickReplies(), getTemplates(),
    searchParams.c ? getConversation(searchParams.c) : Promise.resolve(null),
  ]);
  if (!list) return <p className="rounded-lg bg-white p-4 text-sm text-red-700 shadow-sm ring-1 ring-slate-200">Conversations indisponibles pour le moment.</p>;
  // Modèles qu'on peut envoyer depuis une conversation : approuvés, sans image, carrousel ni bouton à lien variable.
  const usable = (templates?.items ?? []).filter((t) => t.status === "APPROVED" && t.shape?.header !== "IMAGE" && !t.shape?.cards && !t.shape?.buttons.some((b) => b.dynamic));
  return <Inbox initial={list} initialConv={conv} team={team} quick={quick} templates={usable} q={searchParams.q ?? ""} />;
}
