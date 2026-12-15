import Link from "next/link";
import { listAccountManagers, listUsers } from "../backoffice-actions";
import { UsersTable } from "@/components/backoffice/users-table";
import { authedFetch } from "@/lib/server-api";
import type { SiteAccount } from "@/lib/api";
import { can } from "@/lib/admin-perms";
import { TYPE_LABEL } from "@/components/backoffice/ui";

type SP = Record<string, string | undefined>;
const STATUS_TABS = [
  { key: "", label: "Tous" }, { key: "active", label: "Actifs" }, { key: "suspended", label: "Suspendus" }, { key: "banned", label: "Bannis" },
  { key: "deleting", label: "Suppression en cours" }, { key: "deleted", label: "Supprimés" },
];

/** Back-office → Utilisateurs (façon WordPress « Tous les utilisateurs »). */
export default async function AdminUsersPage({ searchParams }: { searchParams: SP }) {
  const sp = searchParams;
  const [data, meRes] = await Promise.all([listUsers(sp), authedFetch("/site/auth/me", { method: "GET" })]);
  const perms = (meRes.data as SiteAccount)?.permissions;
  const canCreate = can(perms, "users.create", "users.manage");
  const bulk = {
    edit: can(perms, "users.edit"), manage: can(perms, "users.manage"),
    assign: can(perms, "users.assign", "users.manage", "accounts.all"), marketing: can(perms, "marketing"),
  };
  const managers = bulk.assign ? await listAccountManagers() : [];
  // Filtres de la liste (pour « toute la liste filtrée » : export, campagne).
  const filters = Object.fromEntries(Object.entries(sp).filter(([k, v]) => k !== "page" && typeof v === "string" && v)) as Record<string, string>;
  const href = (patch: SP) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, page: undefined, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/utilisateurs${s ? `?${s}` : ""}`;
  };
  const statusCounts = data?.counts.status ?? {};
  const all = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.perPage)) : 1;
  const field = "h-10 rounded-md border border-slate-300 bg-white px-3 text-sm";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Utilisateurs</h1>
          <p className="text-sm text-muted">Tous les comptes du site : ouvrez une fiche pour voir l’historique complet, suspendre, bannir ou ajouter une note interne.</p>
        </div>
        {canCreate ? <Link href="/admin/utilisateurs/nouveau" className="shrink-0 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">+ Ajouter un utilisateur</Link> : null}
      </div>

      <div className="flex flex-wrap gap-x-1 gap-y-2 text-sm">
        {STATUS_TABS.map((t, i) => {
          const on = (sp.status ?? "") === t.key;
          return (
            <span key={t.key} className="inline-flex items-center">
              {i ? <span className="mx-1 text-slate-300">|</span> : null}
              <Link href={href({ status: t.key || undefined })} className={on ? "font-bold text-ink" : "text-brand-800 hover:underline"}>{t.label}</Link>
              <span className="ml-1 text-slate-500">({t.key ? statusCounts[t.key] ?? 0 : all})</span>
            </span>
          );
        })}
      </div>

      <form className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200" action="/admin/utilisateurs">
        {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
        <input name="q" defaultValue={sp.q} placeholder="Nom, téléphone, e-mail, identifiant, n° de compte" className={field + " min-w-[14rem] flex-1"} />
        <select name="type" defaultValue={sp.type ?? ""} className={field}>
          <option value="">Tous les types</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v} ({data?.counts.type[k] ?? 0})</option>)}
        </select>
        <select name="verified" defaultValue={sp.verified ?? ""} className={field}>
          <option value="">Vérifiés ou non</option><option value="1">Vérifiés</option><option value="0">Non vérifiés</option>
        </select>
        <select name="sort" defaultValue={sp.sort ?? ""} className={field}>
          <option value="">Plus récents</option><option value="login">Dernière connexion</option><option value="name">Nom</option>
        </select>
        <label className="inline-flex items-center gap-1.5 text-sm"><input type="checkbox" name="admin" value="1" defaultChecked={sp.admin === "1"} /> Administrateurs</label>
        <label className="inline-flex items-center gap-1.5 text-sm"><input type="checkbox" name="email" value="fake" defaultChecked={sp.email === "fake"} /> E-mail fictif{data?.counts.fakeEmails != null ? ` (${data.counts.fakeEmails})` : ""}</label>
        <button className="h-10 rounded-md border border-brand-700 px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50">Filtrer</button>
        {Object.keys(sp).length ? <Link href="/admin/utilisateurs" className="text-sm text-slate-500 hover:underline">Réinitialiser</Link> : null}
      </form>

      {!data ? (
        <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Impossible de charger les utilisateurs.</p>
      ) : data.items.length ? (
        <>
          <UsersTable items={data.items} total={data.total} filters={filters} managers={managers} can={bulk} />
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>{data.total.toLocaleString("fr-FR")} compte(s) · page {data.page} / {pages}</span>
            <div className="flex gap-2">
              {data.page > 1 ? <Link href={href({ page: String(data.page - 1) })} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">← Précédente</Link> : null}
              {data.page < pages ? <Link href={href({ page: String(data.page + 1) })} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">Suivante →</Link> : null}
            </div>
          </div>
        </>
      ) : (
        <p className="rounded-lg bg-white p-8 text-center text-sm text-muted ring-1 ring-slate-200">Aucun compte ne correspond.</p>
      )}
    </div>
  );
}
