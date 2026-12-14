import { ChannelPage } from "@/components/backoffice/commercial-channel";

export const dynamic = "force-dynamic";

export default function Page({ searchParams }: { searchParams: { jours?: string } }) {
  return <ChannelPage channel="whatsapp" jours={searchParams.jours} />;
}
