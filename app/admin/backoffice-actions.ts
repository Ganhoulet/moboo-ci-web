"use server";

// Back-office : utilisateurs, modération, signalements, journal, rôles.
import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";

type R<T = unknown> = { ok: boolean; error?: string; data?: T };
const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;
const qs = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : "";
};

async function get<T>(path: string): Promise<T | null> {
  const { ok, data } = await authedFetch(path, { method: "GET" });
  return ok ? (data as T) : null;
}

async function send<T = any>(path: string, method: string, body: unknown, fallback: string, revalidate?: string[]): Promise<R<T>> {
  const { ok, data } = await authedFetch(path, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  if (!ok) return { ok: false, error: errMsg(data, fallback) };
  for (const p of revalidate ?? []) revalidatePath(p);
  return { ok: true, data };
}

/* ─── Utilisateurs ─────────────────────────────────────────────────────── */

export interface AdminUserRow {
  id: string; appId: number; name: string; phone: string; email: string | null; username: string | null; companyName: string | null;
  accountType: string; city: string | null; commune: string | null; avatarUrl: string | null; status: "active" | "suspended" | "banned";
  verified: boolean; businessVerified?: boolean; isAdmin: boolean; twoFactor: boolean; createdAt: string; lastLoginAt: string | null; listings: number; emailIssue?: string | null;
}
export interface AdminUserPage { total: number; page: number; perPage: number; counts: { status: Record<string, number>; type: Record<string, number>; fakeEmails?: number }; items: AdminUserRow[] }

export const listUsers = async (params: Record<string, string | undefined>) => get<AdminUserPage>(`/site/admin/users${qs(params)}`);
export const getUser = async (id: string) => get<any>(`/site/admin/users/${encodeURIComponent(id)}`);

const userPath = (id: string) => `/admin/utilisateurs/${id}`;
export const updateUserAction = async (id: string, patch: Record<string, unknown>) =>
  send(`/site/admin/users/${encodeURIComponent(id)}`, "PATCH", patch, "Modification impossible.", [userPath(id)]);
export const suspendUserAction = async (id: string, input: { reason: string; days?: number; until?: string; hideListings?: boolean }) =>
  send(`/site/admin/users/${encodeURIComponent(id)}/suspend`, "POST", input, "Suspension impossible.", [userPath(id), "/", "/admin/utilisateurs"]);
export const banUserAction = async (id: string, reason: string) =>
  send(`/site/admin/users/${encodeURIComponent(id)}/ban`, "POST", { reason }, "Bannissement impossible.", [userPath(id), "/", "/admin/utilisateurs"]);
export const reactivateUserAction = async (id: string) =>
  send<{ restored: number }>(`/site/admin/users/${encodeURIComponent(id)}/reactivate`, "POST", undefined, "Réactivation impossible.", [userPath(id), "/", "/admin/utilisateurs"]);
export const logoutUserAction = async (id: string, sessionId?: string) =>
  send<{ count: number }>(`/site/admin/users/${encodeURIComponent(id)}/logout`, "POST", { sessionId }, "Déconnexion impossible.", [userPath(id)]);
export const resetUser2faAction = async (id: string) =>
  send(`/site/admin/users/${encodeURIComponent(id)}/2fa`, "DELETE", undefined, "Réinitialisation impossible.", [userPath(id)]);
export const setUserVerifiedAction = async (id: string, verified: boolean) =>
  send(`/site/admin/users/${encodeURIComponent(id)}/verified`, "POST", { verified }, "Action impossible.", [userPath(id), "/"]);

/* ─── Moboo Resi, mot de passe, photo ──────────────────────────────────── */

export interface ResiPlanItem { listingId: string; title: string; action: "create" | "already" | "move" | "skip"; reason: string; residenceId?: string; from?: string; bookings?: number; reviews: number; photos: number }
export interface ResiPreview {
  account: { id: string; name: string; phone: string; email: string | null; emailIssue: string | null; status: string };
  resiUser: { status: "existing"; id: string; email: string; via: string; hasPassword: boolean } | { status: "create" };
  organization: { status: "existing" | "create"; id?: string; name: string; payoutNumber?: string | null };
  login: { phone: string; email: string | null };
  items: ResiPlanItem[];
  counts: { create: number; move: number; already: number; skip: number; reviews: number; bookings: number };
  warnings: string[]; blocked: boolean;
}
export interface ResiCheck { ok: boolean; checks: { label: string; ok: boolean; detail: string }[]; residences: { id: string; name: string; photos: number; apartments: number; online: boolean }[] }
export interface AccessSent { channel: string; sent: boolean; login: { phone: string; email: string | null }; message: string; waLink: string; expiresInDays: number }
export type AccessChannel = "whatsapp" | "sms" | "email" | "none";

const u = (id: string) => `/site/admin/users/${encodeURIComponent(id)}`;
export const getResiPreview = async (id: string) => get<ResiPreview>(`${u(id)}/resi`);
export const verifyResiAction = async (id: string) => send<ResiCheck>(`${u(id)}/resi/verify`, "GET", undefined, "Vérification impossible.");
export type PayoutInput = { method: string; number: string; name: string };
export const activateResiAction = async (id: string, channel: AccessChannel, listingIds?: string[], payout?: PayoutInput | null) =>
  send<{ result: { created: number; moved: number; already: number; skipped: number; reviews: number; errors?: string[] }; access: AccessSent | null; verification: ResiCheck }>(
    `${u(id)}/resi/activate`, "POST", { channel, listingIds, ...(payout ? { payout } : {}) }, "Activation impossible.", [userPath(id)]);
export const sendAccessAction = async (id: string, channel: AccessChannel, resi: boolean) =>
  send<AccessSent>(`${u(id)}/access`, "POST", { channel, resi }, "Envoi impossible.", [userPath(id)]);
export const setPasswordAction = async (id: string, password: string) =>
  send(`${u(id)}/password`, "POST", { password }, "Mot de passe non enregistré.", [userPath(id)]);
export const uploadAvatarAction = async (id: string, image: string) =>
  send<{ avatarUrl: string }>(`${u(id)}/avatar`, "POST", { image }, "Photo non enregistrée.", [userPath(id)]);

/* ─── Créer un utilisateur, rattachements (account manager, agence) ───── */

export interface CreateUserInput {
  firstName?: string; lastName?: string; phone: string; whatsapp?: string; email?: string;
  accountType: string; accountSubtype?: string; companyName?: string; city?: string; commune?: string;
  serviceAreas?: string; channel: "whatsapp" | "sms" | "email" | "none"; managerId?: string;
}
export interface CreateUserResult {
  ok: boolean; error?: string; existingId?: string; id?: string;
  access?: { channel: string; sent: Record<string, boolean>; message: string; waLink: string; expiresInDays: number } | null; accessError?: string | null;
}
export async function createUserAction(input: CreateUserInput): Promise<CreateUserResult> {
  const { ok, data } = await authedFetch("/site/admin/users", { method: "POST", body: JSON.stringify(input) });
  const d = data as any;
  if (!ok) return { ok: false, error: errMsg(d, "Création impossible."), existingId: d?.existingId ?? d?.error?.existingId };
  revalidatePath("/admin/utilisateurs");
  return { ok: true, id: d?.id, access: d?.access ?? null, accessError: d?.accessError ?? null };
}

export interface AccountManagerOption { id: string; name: string; accounts: number }
export interface UserLinks {
  manager: { id: string; name: string; since: string } | null;
  agency: { id: string; name: string; role: string } | null;
  members: { id: string; accountId: string | null; role: string; name: string; phone: string }[];
  canJoinAgency: boolean;
}
export const listAccountManagers = async () => (await get<AccountManagerOption[]>("/site/admin/user-managers")) ?? [];
export const getUserLinks = async (id: string) => get<UserLinks>(`${u(id)}/links`);
export const setUserManagerAction = async (id: string, managerId: string | null) =>
  send(`${u(id)}/manager`, "PUT", { managerId }, "Affectation impossible.", [userPath(id)]);
export const setUserAgencyAction = async (id: string, agency: string, role?: string) =>
  send<{ agency: { id: string; name: string } }>(`${u(id)}/agency`, "PUT", { agency, role }, "Rattachement impossible.", [userPath(id)]);
export const leaveUserAgencyAction = async (id: string) =>
  send(`${u(id)}/agency`, "DELETE", undefined, "Retrait impossible.", [userPath(id)]);

/* ─── Actions groupées (cases à cocher) ─────────────────────────────────── */

export interface BulkInput {
  action: "type" | "suspend" | "reactivate" | "manager" | "campaign"; ids?: string[]; all?: boolean; filters?: Record<string, string>;
  accountType?: string; reason?: string; days?: number; hideListings?: boolean; managerId?: string | null; channel?: string; name?: string;
}
export interface BulkResult { ok: boolean; done?: number; total?: number; errors?: { id: string; name: string; error: string }[]; campaignId?: string }
export const bulkUsersAction = async (input: BulkInput) =>
  send<BulkResult>("/site/admin/users/bulk", "POST", input, "Action impossible.", ["/admin/utilisateurs"]);

/* ─── Notes internes ───────────────────────────────────────────────────── */

export interface AdminNote { id: string; body: string; authorId: string | null; authorName: string | null; createdAt: string }
export const addNoteAction = async (type: "account" | "listing", id: string, body: string) =>
  send<AdminNote>(`/site/admin/notes/${type}/${encodeURIComponent(id)}`, "POST", { body }, "Note non enregistrée.");
export const removeNoteAction = async (noteId: string) =>
  send(`/site/admin/notes/${encodeURIComponent(noteId)}`, "DELETE", undefined, "Suppression impossible.");

/* ─── Modération ───────────────────────────────────────────────────────── */

export interface ModerationSummary { mode: string; pending: number; changes: number; rejected: number; suspended: number; reports: number; rejectReasons: string[] }
export const getModerationSummary = async () => get<ModerationSummary>("/site/admin/moderation/summary");
export const getModerationQueue = async (params: Record<string, string | undefined>) => get<any>(`/site/admin/moderation/listings${qs(params)}`);
export const getReports = async (params: Record<string, string | undefined>) => get<any>(`/site/admin/moderation/reports${qs(params)}`);

export const decideListingAction = async (id: string, decision: "approve" | "reject" | "changes", note?: string) =>
  send(`/site/admin/moderation/listings/${encodeURIComponent(id)}`, "POST", { decision, note }, "Décision impossible.", ["/admin/moderation", "/"]);
export const bulkDecideAction = async (ids: string[], decision: "approve" | "reject" | "changes", note?: string) =>
  send<{ done: number }>("/site/admin/moderation/listings/bulk", "POST", { ids, decision, note }, "Décision impossible.", ["/admin/moderation", "/"]);
export const handleReportAction = async (id: string, input: { status: "resolved" | "dismissed"; resolution?: string; hideListing?: boolean; allOnTarget?: boolean }) =>
  send<{ count: number }>(`/site/admin/moderation/reports/${encodeURIComponent(id)}`, "PATCH", input, "Traitement impossible.", ["/admin/moderation", "/"]);

/* ─── Journal ──────────────────────────────────────────────────────────── */

export interface AuditRow { id: string; actorId: string | null; actorName: string | null; action: string; entityType: string | null; entityId: string | null; summary: string; changes: any; ip: string | null; createdAt: string }
export const getAudit = async (params: Record<string, string | undefined>) =>
  get<{ total: number; page: number; perPage: number; items: AuditRow[]; actors: { id: string; name: string; count: number }[]; entityTypes: { key: string; count: number }[] }>(`/site/admin/audit${qs(params)}`);

/* ─── Rôles ────────────────────────────────────────────────────────────── */

export interface RoleRow { key: string; name: string; description: string; permissions: string[]; builtin: boolean; members: number }
export interface PermissionDef { key: string; label: string; group: string }
export const getRoles = async () => get<{ roles: RoleRow[]; permissions: PermissionDef[] }>("/site/admin/roles");
export const createRoleAction = async (input: { name: string; description?: string; permissions: string[] }) =>
  send<RoleRow>("/site/admin/roles", "POST", input, "Création impossible.", ["/admin/roles"]);
export const updateRoleAction = async (key: string, input: { name?: string; description?: string; permissions?: string[] }) =>
  send(`/site/admin/roles/${encodeURIComponent(key)}`, "PUT", input, "Enregistrement impossible.", ["/admin/roles"]);
export const deleteRoleAction = async (key: string) =>
  send(`/site/admin/roles/${encodeURIComponent(key)}`, "DELETE", undefined, "Suppression impossible.", ["/admin/roles"]);
export const setAdminRoleAction = async (id: string, role: string) =>
  send(`/site/admin/admins/${encodeURIComponent(id)}/role`, "PUT", { role }, "Changement impossible.", ["/admin/administrateurs", "/admin/roles"]);

/* ─── Suppressions de compte ───────────────────────────────────────────── */

export interface DeletionRow { id: string; accountId: string | null; phone: string; email: string | null; scope: "site" | "app" | "pro"; reason: string | null; reasonLabel: string | null; details: string | null; status: string; scheduledAt: string | null; handledBy: string | null; handledAt: string | null; createdAt: string }
export const getDeletions = async (status?: string) => get<{ items: DeletionRow[]; counts: Record<string, number> }>(`/site/admin/deletions${qs({ status })}`);
export const markDeletionDoneAction = async (id: string) => send(`/site/admin/deletions/${encodeURIComponent(id)}/done`, "POST", undefined, "Action impossible.", ["/admin/utilisateurs/suppressions"]);
export const cancelUserDeletionAction = async (id: string) => send(`/site/admin/users/${encodeURIComponent(id)}/deletion/cancel`, "POST", undefined, "Annulation impossible.", [`/admin/utilisateurs/${id}`, "/admin/utilisateurs/suppressions"]);
export const purgeUserAction = async (id: string) => send(`/site/admin/users/${encodeURIComponent(id)}/deletion/purge`, "POST", undefined, "Suppression impossible.", [`/admin/utilisateurs/${id}`, "/admin/utilisateurs/suppressions"]);
