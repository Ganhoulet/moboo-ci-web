import Link from "next/link";
import { getOtpLog } from "../actions";

export const dynamic = "force-dynamic";

const CANAUX = [
  ["", "Tous"], ["whatsapp", "WhatsApp"], ["sms", "SMS"], ["email", "E-mail"], ["whatsapp_failed", "WhatsApp non remis"], ["none", "Non envoyés"],
] as const;
const LABEL: Record<string, string> = { whatsapp: "WhatsApp", sms: "SMS", email: "E-mail", none: "Non envoyé", whatsapp_failed: "WhatsApp non remis" };
const COLOR: Record<string, string> = {
  whatsapp: "bg-emerald-100 text-emerald-800", sms: "bg-sky-100 text-sky-800", email: "bg-violet-100 text-violet-800",
  none: "bg-red-100 text-red-800", whatsapp_failed: "bg-red-100 text-red-800",
};
const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Centre marketing → Canaux d'envoi → Journal des codes de vérification (connexion, inscription). */
export default async function OtpJournal({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const p = { canal: searchParams.canal, source: searchParams.source, q: searchParams.q };
  const page = Number(searchParams.page) || 1;
  const j = await getOtpLog({ ...p, page: String(page) });
  const href = (over: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams(Object.entries({ ...p, page: undefined, ...over }).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString();
    return `/admin/centre-marketing/canaux/codes${qs ? `?${qs}` : ""}`;
  };
  if (!j) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Journal indisponible (permission « Réglages du site » requise).</p>;
  const total24 = Object.values(j.last24).reduce((a, b) => a + b, 0);
  const lost24 = (j.last24.none ?? 0) + (j.last24.whatsapp_failed ?? 0);

  return (
    <div className="space-y-4">
      <div>
        <Link href="/admin/centre-marketing/canaux" className="text-sm font-semibold text-brand-800 hover:underline">← Canaux d’envoi</Link>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">Journal des codes de vérification</h1>
        <p className="max-w-3xl text-sm text-muted">
          Chaque code demandé sur le site ou dans l’application Moboo.ci : par où il est parti, les essais successifs et l’erreur du fournisseur s’il y en a une.
          Les numéros sont masqués et les codes ne sont jamais affichés. L’ordre des canaux se règle dans <Link href="/admin/reglages/auth" className="font-semibold text-brand-800 hover:underline">Réglages › Connexion et inscription</Link>.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Dernières 24 h", String(total24)],
          ["WhatsApp", String(j.last24.whatsapp ?? 0)],
          ["SMS", String(j.last24.sms ?? 0)],
          ["Non envoyés / non remis", String(lost24)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-white p-4 ring-1 ring-slate-200">
            <p className="text-xs font-semibold text-muted">{k}</p>
            <p className={"mt-1 font-display text-2xl font-extrabold " + (k.startsWith("Non") && lost24 ? "text-red-700" : "text-ink")}>{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {CANAUX.map(([k, label]) => (
          <Link key={k} href={href({ canal: k || undefined })}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + ((p.canal ?? "") === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>{label}</Link>
        ))}
        <span className="mx-1 text-slate-300">|</span>
        {([["", "Site + app"], ["site", "Site"], ["app", "Application"]] as const).map(([k, label]) => (
          <Link key={k} href={href({ source: k || undefined })}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + ((p.source ?? "") === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>{label}</Link>
        ))}
        <form action="/admin/centre-marketing/canaux/codes" className="ml-auto flex gap-2">
          {p.canal ? <input type="hidden" name="canal" value={p.canal} /> : null}
          {p.source ? <input type="hidden" name="source" value={p.source} /> : null}
          <input name="q" defaultValue={p.q ?? ""} placeholder="4 derniers chiffres du numéro" className="rounded-md px-3 py-1.5 ring-1 ring-slate-300" />
          <button className="rounded-md bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-300">Chercher</button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-muted">
            <tr><th className="px-3 py-2">Heure (Abidjan)</th><th className="px-3 py-2">Numéro</th><th className="px-3 py-2">Origine</th><th className="px-3 py-2">Canal</th><th className="px-3 py-2">Essais</th><th className="px-3 py-2">Code utilisé</th></tr>
          </thead>
          <tbody>
            {j.rows.length ? j.rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 align-top">
                <td className="whitespace-nowrap px-3 py-2">{when(r.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-2 font-mono">{r.phone}</td>
                <td className="px-3 py-2">{r.source === "app" ? "Application" : "Site"}</td>
                <td className="px-3 py-2"><span className={"rounded px-1.5 py-0.5 text-xs font-semibold " + (COLOR[r.channel ?? "none"] ?? "bg-slate-100")}>{LABEL[r.channel ?? "none"] ?? r.channel}</span></td>
                <td className="px-3 py-2 text-slate-700">{r.delivery || "—"}</td>
                <td className="px-3 py-2">{r.used ? "Oui" : "—"}</td>
              </tr>
            )) : (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Aucun code pour ces filtres.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {j.pages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="font-semibold text-brand-800 hover:underline">← Plus récents</Link> : <span />}
          <span className="text-muted">Page {page} / {j.pages} · {j.total} code(s)</span>
          {page < j.pages ? <Link href={href({ page: page + 1 })} className="font-semibold text-brand-800 hover:underline">Plus anciens →</Link> : <span />}
        </div>
      ) : null}
    </div>
  );
}
