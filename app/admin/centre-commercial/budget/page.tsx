import { BudgetForm } from "@/components/backoffice/commercial-budget";
import { BudgetMeters, Card, Unavailable } from "@/components/backoffice/commercial-ui";
import { getOverview } from "../actions";

export const dynamic = "force-dynamic";

export default async function Budget() {
  const o = await getOverview("30");
  if (!o) return <Unavailable />;
  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <BudgetForm initial={o.budget} />
      <div><Card title="Où vous en êtes"><BudgetMeters o={o} /></Card></div>
    </div>
  );
}
