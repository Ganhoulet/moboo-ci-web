import Link from "next/link";
import { authedFetch } from "@/lib/server-api";
import type { SiteAccount } from "@/lib/api";
import { can } from "@/lib/admin-perms";
import { listAccountManagers } from "../../backoffice-actions";
import { UserCreateForm } from "@/components/backoffice/user-create-form";

/** Back-office → Utilisateurs → Ajouter un utilisateur. */
export default async function NewUserPage() {
  const meRes = await authedFetch("/site/auth/me", { method: "GET" });
  const me = meRes.data as SiteAccount;
  const canAssign = can(me?.permissions, "users.assign", "users.manage", "accounts.all");
  const managers = canAssign ? await listAccountManagers() : [];
  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/admin/utilisateurs" className="text-sm font-semibold text-brand-800 hover:underline">← Utilisateurs</Link>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Ajouter un utilisateur</h1>
        <p className="text-sm text-muted">Le compte est créé tout de suite ; la personne reçoit un lien pour choisir son mot de passe.</p>
      </div>
      <UserCreateForm managers={managers} canAssign={canAssign} />
    </div>
  );
}
