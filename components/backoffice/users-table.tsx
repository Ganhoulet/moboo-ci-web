"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bulkUsersAction, type AccountManagerOption, type AdminUserRow, type BulkInput, type BulkResult } from "@/app/admin/backoffice-actions";
import { Avatar, Pill, TYPE_LABEL, ago, fmtDate } from "./ui";

type Action = BulkInput["action"] | "export" | "";
const DURATIONS = [{ days: 1, label: "24 heures" }, { days: 7, label: "7 jours" }, { days: 30, label: "30 jours" }, { days: 0, label: "Sans date de fin" }];

/**
 * Liste des utilisateurs avec cases à cocher et actions groupées (façon WordPress
 * « Actions groupées ») : type, suspension, réactivation, account manager, export,
 * campagne. Chaque action n'apparaît qu'avec le droit qui la permet (l'API vérifie aussi).
 */
export function UsersTable({ items, total, filters, can, managers }: {
  items: AdminUserRow[]; total: number; filters: Record<string, string>; managers: AccountManagerOption[];
  can: { edit: boolean; manage: boolean; assign: boolean; marketing: boolean };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [action, setAction] = useState<Action>("");
  const [o, setO] = useState({ accountType: "agent", reason: "", days: 7, hide: true, managerId: "", channel: "whatsapp", all: false, format: "excel" });
  const [res, setRes] = useState<(BulkResult & { error?: string; label?: string }) | null>(null);
  const allOnPage = items.length > 0 && items.every((u) => sel.has(u.id));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSel(allOnPage ? new Set() : new Set(items.map((u) => u.id)));
  const ids = [...sel];

  const options: [Action, string, boolean][] = [
    ["type", "Changer le type", can.edit || can.manage],
    ["suspend", "Suspendre", can.manage],
    ["reactivate", "Réactiver", can.manage],
    ["manager", "Affecter à un account manager", can.assign],
    ["campaign", "Ajouter à une campagne", can.marketing],
    ["export", "Exporter (Excel ou CSV)", can.manage],
  ];
  const visible = options.filter(([, , ok]) => ok);
  const needsSelection = !(action === "campaign" && o.all) && !(action === "export" && o.all);

  const exportHref = () => {
    const p = new URLSearchParams(o.all ? filters : {});
    if (!o.all) p.set("ids", ids.join(","));
    p.set("format", o.format);
    return `/admin/utilisateurs/export?${p}`;
  };
  const apply = () => {
    if (!action) return;
    if (needsSelection && !ids.length) return setRes({ ok: false, error: "Cochez au moins un compte." });
    if (action === "export") { window.location.href = exportHref(); return; }
    if (action === "suspend" && !o.reason.trim()) return setRes({ ok: false, error: "Indiquez le motif de la suspension." });
    const n = action === "campaign" && o.all ? total : ids.length;
    const what = visible.find(([k]) => k === action)?.[1] ?? "";
    if (action !== "campaign" && !window.confirm(`${what} : ${n} compte(s). Continuer ?`)) return;
    const input: BulkInput = action === "campaign"
      ? { action, channel: o.channel, ...(o.all ? { all: true, filters } : { ids }) }
      : { action, ids, accountType: o.accountType, reason: o.reason, days: o.days || undefined, hideListings: o.hide, managerId: o.managerId || null };
    start(async () => {
      const r = await bulkUsersAction(input);
      setRes(r.ok ? { ...(r.data as BulkResult), ok: true, label: what } : { ok: false, error: r.error });
      if (r.ok) { if (action !== "campaign") setSel(new Set()); router.refresh(); }
    });
  };
  const field = "h-9 rounded-md border border-slate-300 bg-white px-2 text-sm";

  return (
    <div className="space-y-2">
      {visible.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-2.5 text-sm shadow-sm ring-1 ring-slate-200">
          <span className="font-semibold text-ink">{ids.length ? `${ids.length} coché(s)` : "Actions groupées"}</span>
          <select aria-label="Action groupée" value={action} onChange={(e) => { setAction(e.target.value as Action); setRes(null); }} className={field}>
            <option value="">— Choisir —</option>
            {visible.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {action === "type" ? (
            <select aria-label="Nouveau type" value={o.accountType} onChange={(e) => setO({ ...o, accountType: e.target.value })} className={field}>
              {Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          ) : null}
          {action === "suspend" ? (
            <>
              <input aria-label="Motif" value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} placeholder="Motif (envoyé par e-mail)" className={field + " min-w-[12rem] flex-1"} />
              <select aria-label="Durée" value={o.days} onChange={(e) => setO({ ...o, days: Number(e.target.value) })} className={field}>
                {DURATIONS.map((d) => <option key={d.days} value={d.days}>{d.label}</option>)}
              </select>
              <label className="inline-flex items-center gap-1"><input type="checkbox" checked={o.hide} onChange={(e) => setO({ ...o, hide: e.target.checked })} /> Masquer les annonces</label>
            </>
          ) : null}
          {action === "manager" ? (
            <select aria-label="Account manager" value={o.managerId} onChange={(e) => setO({ ...o, managerId: e.target.value })} className={field}>
              <option value="">— Retirer du portefeuille —</option>
              {managers.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.accounts})</option>)}
            </select>
          ) : null}
          {action === "campaign" ? (
            <select aria-label="Canal" value={o.channel} onChange={(e) => setO({ ...o, channel: e.target.value })} className={field}>
              <option value="whatsapp">WhatsApp</option><option value="email">E-mail</option><option value="sms">SMS</option>
            </select>
          ) : null}
          {action === "export" ? (
            <select aria-label="Format" value={o.format} onChange={(e) => setO({ ...o, format: e.target.value })} className={field}>
              <option value="excel">Excel (;)</option><option value="csv">CSV (,)</option>
            </select>
          ) : null}
          {action === "campaign" || action === "export" ? (
            <label className="inline-flex items-center gap-1"><input type="checkbox" checked={o.all} onChange={(e) => setO({ ...o, all: e.target.checked })} /> Toute la liste filtrée ({total.toLocaleString("fr-FR")})</label>
          ) : null}
          <button type="button" disabled={pending || !action} onClick={apply} className="h-9 rounded-md bg-brand-700 px-3 font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
            {pending ? "En cours…" : "Appliquer"}
          </button>
          {ids.length ? <button type="button" onClick={() => setSel(new Set())} className="text-slate-500 hover:underline">Tout décocher</button> : null}
        </div>
      ) : null}

      {res ? (
        <div role="status" className={"rounded-md px-3 py-2 text-sm ring-1 " + (res.ok && !res.errors?.length ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : res.ok ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-red-50 text-red-700 ring-red-200")}>
          {!res.ok ? res.error : res.campaignId ? (
            <>Brouillon de campagne créé pour {res.total} compte(s). Rien n’est encore envoyé : <Link href={`/admin/centre-marketing/campagnes/${res.campaignId}`} className="font-semibold underline">écrire le message et l’envoyer</Link>.</>
          ) : (
            <>
              {res.label} : {res.done} compte(s) sur {res.total}.
              {res.errors?.length ? <ul className="mt-1 list-disc pl-5">{res.errors.map((e) => <li key={e.id}><Link href={`/admin/utilisateurs/${e.id}`} className="underline">{e.name}</Link> : {e.error}</li>)}</ul> : null}
            </>
          )}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {visible.length ? <th className="w-10 px-4 py-2.5"><input type="checkbox" aria-label="Tout cocher sur la page" checked={allOnPage} onChange={toggleAll} /></th> : null}
              <th className="px-4 py-2.5 font-semibold">Compte</th>
              <th className="px-4 py-2.5 font-semibold">Type</th>
              <th className="px-4 py-2.5 font-semibold">Annonces</th>
              <th className="px-4 py-2.5 font-semibold">Statut</th>
              <th className="px-4 py-2.5 font-semibold">Inscrit</th>
              <th className="px-4 py-2.5 font-semibold">Dernière connexion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((u) => (
              <tr key={u.id} className={sel.has(u.id) ? "bg-brand-50/40" : "hover:bg-slate-50/60"}>
                {visible.length ? <td className="px-4 py-3"><input type="checkbox" aria-label={`Cocher ${u.name || u.phone}`} checked={sel.has(u.id)} onChange={() => toggle(u.id)} /></td> : null}
                <td className="px-4 py-3">
                  <Link href={`/admin/utilisateurs/${u.id}`} className="flex items-center gap-3">
                    <Avatar name={u.name} url={u.avatarUrl} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-semibold text-brand-800 hover:underline">
                        {u.name || u.phone}
                        {u.verified ? <span title="Compte vérifié" className="text-sky-600">✔</span> : null}
                        {u.isAdmin ? <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Admin</span> : null}
                        {u.emailIssue ? <span title={u.emailIssue} className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">E-mail fictif</span> : null}
                      </span>
                      <span className="block truncate text-xs text-muted">{u.phone}{u.email ? ` · ${u.email}` : ""}{u.username ? ` · @${u.username}` : ""}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{TYPE_LABEL[u.accountType] ?? u.accountType}{u.companyName ? <span className="block text-xs text-muted">{u.companyName}</span> : null}</td>
                <td className="px-4 py-3 text-slate-600">{u.listings}</td>
                <td className="px-4 py-3"><Pill s={u.status} /></td>
                <td className="px-4 py-3 text-slate-600">{fmtDate(u.createdAt)}</td>
                <td className="px-4 py-3 text-slate-600">{ago(u.lastLoginAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
