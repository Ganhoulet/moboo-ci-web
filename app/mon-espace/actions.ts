"use server";

import { revalidatePath } from "next/cache";
import { authedFetch } from "@/lib/server-api";
import { getSession, setProfile } from "@/lib/session";
import { siteRequestOtp } from "@/lib/api";
import type { Property } from "@/lib/property";
import type { Invoice } from "@/app/admin/immobilier/actions";
import { flashTrack } from "@/lib/track-flash";

const errMsg = (data: any, fallback: string) =>
  (Array.isArray(data?.message) ? data.message[0] : data?.message)
  || (Array.isArray(data?.error?.message) ? data.error.message[0] : data?.error?.message) || fallback;

/* ─── Mes annonces ─────────────────────────────────────────────────────── */

export interface MyListing {
  id: string;
  title: string;
  transaction: "rent" | "sale";
  propertyType: string;
  price: number;
  city: string;
  commune: string | null;
  status: string;
  views: number;
  inquiries: number;
  callClicks: number;
  whatsappClicks: number;
  photo: string | null;
  photoCount: number;
  featured?: boolean;
  awaitingPayment?: boolean;
  moderation?: "pending" | "approved" | "rejected" | "changes" | "suspended";
  moderationNote?: string | null;
  /** Même bien déjà publié par ce compte : annonce gardée dans les listes. */
  copyOfId?: string | null;
  /** Ce qui manque à l'annonce ; prix : correction probable à confirmer. */
  gaps?: { key: "price" | "description" | "place" | "photos"; suggest?: number }[];
  expiresAt?: string | null;
  /** En ligne depuis longtemps, pas confirmée récemment : « Toujours disponible ? ». */
  askAvailable?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MyListings {
  totalListings: number;
  activeListings: number;
  totalViews: number;
  totalCalls: number;
  totalWhatsapp: number;
  totalInquiries: number;
  items: MyListing[];
}

export async function listMyListings(): Promise<MyListings | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/listings", { method: "GET" });
  return ok ? (data as MyListings) : null;
}

export async function getMyListing(id: string): Promise<Record<string, any> | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? data : null;
}

export type SaveResult = { ok: boolean; id?: string; error?: string; paymentUrl?: string | null; moderation?: "pending" };

/** Création (id absent) ou modification d'une annonce. */
export async function saveListingAction(id: string | null, payload: Record<string, any>): Promise<SaveResult> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch(id ? `/site/me/listings/${encodeURIComponent(id)}` : "/site/me/listings", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  if (!ok) return { ok: false, error: errMsg(data, "Enregistrement impossible. Réessayez.") };
  revalidatePath("/mon-espace", "layout");
  if (!id) flashTrack("publish_listing");
  // Publication payante : paiement mobile money (ou facture réglée d'office si gratuit).
  const pay = data?.payment;
  if (pay && !pay.paid) return { ok: true, id: data?.id, paymentUrl: pay.paymentUrl ?? `/mon-espace/annonces?facture=${pay.invoiceId}` };
  // Modification renvoyée en validation (back-office → Modération) : l'annonce est masquée en attendant.
  return { ok: true, id: data?.id ?? id ?? undefined, ...(data?.moderation === "pending" ? { moderation: "pending" as const } : {}) };
}

/** Payer la publication d'une annonce en attente (mode « payante à l'annonce »). */
export async function payListingAction(id: string): Promise<{ ok: boolean; paymentUrl?: string | null; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/pay`, { method: "POST" });
  if (!ok) return { ok: false, error: errMsg(data, "Paiement impossible pour le moment.") };
  revalidatePath("/mon-espace", "layout");
  return { ok: true, paymentUrl: data.paid ? null : data.paymentUrl ?? `/mon-espace/annonces?facture=${data.invoiceId}` };
}

export async function setListingStatusAction(id: string, status: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
  revalidatePath("/mon-espace", "layout");
  return ok ? { ok: true } : { ok: false, error: errMsg(data, "Action impossible.") };
}

/** « Toujours disponible » : l'annonce reste en ligne, la question ne revient pas tout de suite. */
export async function confirmListingAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify({ status: "ACTIVE", confirm: true }) });
  revalidatePath("/mon-espace", "layout");
  return ok ? { ok: true } : { ok: false, error: errMsg(data, "Action impossible.") };
}

/** « Ce sont deux biens différents » : l'annonce revient dans les listes. */
export async function notCopyAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/not-copy`, { method: "PATCH" });
  revalidatePath("/mon-espace", "layout");
  return ok ? { ok: true } : { ok: false, error: errMsg(data, "Action impossible.") };
}

/** Mettre en vedette (crédit du forfait) ou retirer. */
export async function featureListingAction(id: string, on: boolean, pay = false): Promise<{ ok: boolean; error?: string; paymentUrl?: string | null }> {
  const { ok, data } = await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/feature`, { method: "POST", body: JSON.stringify({ on, pay }) });
  revalidatePath("/", "layout");
  if (!ok) return { ok: false, error: errMsg(data, "Action impossible.") };
  const p = data?.payment;
  return { ok: true, paymentUrl: p && !p.paid ? p.paymentUrl ?? `/mon-espace/annonces?facture=${p.invoiceId}` : null };
}

/* ─── Forfait et factures ──────────────────────────────────────────────── */

export interface MySubscription {
  enabled: boolean; submissionMode: "free" | "membership" | "per_listing"; requirePackage: boolean; freeListings: number;
  listingPrice: number; featuredPrice: number; limit: number; used: number; remaining: number;
  subscription: { id: string; packageName: string; listings: number; featured: number; featuredUsed: number; featuredLeft: number; startsAt: string; endsAt: string } | null;
}

export async function getMySubscription(): Promise<MySubscription | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/subscription", { method: "GET" });
  return ok ? data : null;
}

export async function listMyInvoices(): Promise<Invoice[]> {
  if (!getSession()) return [];
  const { ok, data } = await authedFetch("/site/me/invoices", { method: "GET" });
  return ok && Array.isArray(data?.items) ? data.items : [];
}

export async function getMyInvoice(id: string): Promise<Invoice | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch(`/site/me/invoices/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? data : null;
}

/** Achat d'un forfait : lien de paiement mobile money (ou activation immédiate si gratuit). */
export async function checkoutPackageAction(packageId: string): Promise<{ ok: boolean; paymentUrl?: string | null; invoiceId?: string; paid?: boolean; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch(`/site/me/packages/${encodeURIComponent(packageId)}/checkout`, { method: "POST" });
  if (!ok) return { ok: false, error: errMsg(data, "Paiement impossible pour le moment.") };
  revalidatePath("/mon-espace", "layout");
  return { ok: true, paymentUrl: data.paymentUrl, invoiceId: data.invoiceId, paid: data.paid };
}

export async function duplicateListingAction(id: string): Promise<void> {
  await authedFetch(`/site/me/listings/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
  revalidatePath("/mon-espace", "layout");
}

export async function deleteListingAction(id: string): Promise<void> {
  await authedFetch(`/site/me/listings/${encodeURIComponent(id)}`, { method: "DELETE" });
  revalidatePath("/mon-espace", "layout");
}

/** Image compressée côté navigateur (data URI) → URL publique du stockage Moboo. */
export async function uploadImageAction(image: string, kind: "annonce" | "avatar" = "annonce"): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch("/site/me/uploads", { method: "POST", body: JSON.stringify({ image, kind }) });
  return ok && data?.url ? { ok: true, url: data.url } : { ok: false, error: errMsg(data, "Envoi de la photo impossible.") };
}

/* ─── Statistiques ─────────────────────────────────────────────────────── */

export interface StatPoint { day: string; views: number; inquiries: number; calls: number; whatsapp: number }

export interface Stats {
  days: number;
  totals: { views: number; inquiries: number; calls: number; whatsapp: number };
  series: StatPoint[];
  top: {
    id: string; title: string; status: string; totalViews: number; totalCalls: number; totalWhatsapp: number;
    views: number; inquiries: number; calls: number; whatsapp: number;
  }[];
  /** Champs enrichis (absents si le serveur ne les fournit pas). */
  previous?: { views: number; inquiries: number; calls: number; whatsapp: number };
  contactRate?: number | null;
  listings?: StatListing[];
  pipeline?: { new: number; contacted: number; visit: number; negotiation: number; won: number; lost: number };
  responseHours?: number | null;
  deals?: { sold: number; rented: number };
  reviews?: { count: number; rating: number | null };
  sources?: { app: number; site: number };
  impressions?: number;
  shares?: number;
  proPageViews?: number;
  /** Visites de la page pro venues d'un partage (?src=…) et clics « Partager mon profil ». */
  proSharedViews?: number;
  proShares?: number;
  communes?: { name: string; count: number }[];
}

export interface StatListing {
  id: string; title: string; photo: string | null; status: string; daysOnline: number;
  views: number; inquiries: number; calls: number; whatsapp: number; favorites: number; shares: number;
  photos: number; priceVsArea: number | null; lastContactAt: string | null; tips: string[];
}

export async function getStats(days = 30): Promise<Stats | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch(`/site/me/stats?days=${days}`, { method: "GET" });
  return ok ? (data as Stats) : null;
}

/* ─── Demandes (suivi) ─────────────────────────────────────────────────── */

export interface Inquiry {
  id: string;
  listingId: string | null;
  listingTitle: string | null;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  kind: string;
  preferredDate: string | null;
  userType?: string | null;
  source?: "site" | "app";
  status: string;
  note: string | null;
  createdAt: string;
}

export async function listMyInquiries(): Promise<Inquiry[]> {
  if (!getSession()) return [];
  const { ok, data } = await authedFetch("/site/me/inquiries", { method: "GET" });
  return ok && Array.isArray(data?.items) ? (data.items as Inquiry[]) : [];
}

export async function updateInquiryAction(id: string, patch: { status?: string; note?: string }): Promise<{ ok: boolean }> {
  const { ok } = await authedFetch(`/site/me/inquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
  if (ok) revalidatePath("/mon-espace", "layout");
  return { ok };
}

/* ─── Messages ─────────────────────────────────────────────────────────── */

export interface ConversationSummary {
  id: string;
  role: "owner" | "client";
  listingId: string | null;
  listingTitle: string | null;
  listingPhoto: string | null;
  counterpart: { name: string; avatarUrl: string | null };
  lastMessage: string | null;
  lastMessageAt: string;
  unread: number;
}

export interface ChatMessage { id: string; mine: boolean; body: string; createdAt: string }

export interface Conversation {
  id: string;
  role: "owner" | "client";
  listingId: string | null;
  listingTitle: string | null;
  listingPhoto: string | null;
  inquiryId: string | null;
  counterpart: { name: string; avatarUrl: string | null; phone?: string; username?: string | null };
  messages: ChatMessage[];
}

export async function listConversations(): Promise<ConversationSummary[]> {
  if (!getSession()) return [];
  const { ok, data } = await authedFetch("/site/me/conversations", { method: "GET" });
  return ok && Array.isArray(data?.items) ? (data.items as ConversationSummary[]) : [];
}

export async function unreadMessages(): Promise<number> {
  if (!getSession()) return 0;
  const { ok, data } = await authedFetch("/site/me/conversations/unread", { method: "GET" });
  return ok ? Number(data?.count) || 0 : 0;
}

export async function getConversation(id: string): Promise<Conversation | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch(`/site/me/conversations/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? (data as Conversation) : null;
}

/** Recharge le fil (sondage périodique de la page ouverte). */
export async function refreshConversationAction(id: string): Promise<ChatMessage[] | null> {
  return (await getConversation(id))?.messages ?? null;
}

export async function sendMessageAction(id: string, body: string): Promise<{ ok: boolean; message?: ChatMessage; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch(`/site/me/conversations/${encodeURIComponent(id)}/messages`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
  if (!ok) return { ok: false, error: errMsg(data, "Envoi impossible. Réessayez.") };
  revalidatePath("/mon-espace/messages");
  return { ok: true, message: data as ChatMessage };
}

/** Annonceur : ouvre (ou retrouve) le fil d'une demande reçue. */
export async function openInquiryConversationAction(inquiryId: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/conversations/from-inquiry/${encodeURIComponent(inquiryId)}`, { method: "POST" });
  return ok && data?.id ? { ok: true, id: data.id } : { ok: false, error: errMsg(data, "Conversation indisponible pour cette demande.") };
}

/* ─── Favoris ──────────────────────────────────────────────────────────── */

export async function listAccountFavorites(): Promise<Property[]> {
  if (!getSession()) return [];
  const { ok, data } = await authedFetch("/site/me/favorites", { method: "GET" });
  return ok && Array.isArray(data) ? (data as Property[]) : [];
}

/** Appelé par le bouton ♥ : sans compte connecté, rien n'est envoyé (favoris locaux). */
export async function toggleAccountFavoriteAction(item: Property, on: boolean): Promise<void> {
  if (!getSession()) return;
  if (on) await authedFetch("/site/me/favorites", { method: "POST", body: JSON.stringify({ item }) });
  else await authedFetch(`/site/me/favorites/${encodeURIComponent(item.id)}`, { method: "DELETE" });
}

/** Fusionne les favoris de l'appareil avec ceux du compte, renvoie la liste complète. */
export async function syncFavoritesAction(items: Property[]): Promise<Property[] | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/favorites/sync", { method: "POST", body: JSON.stringify({ items }) });
  return ok && Array.isArray(data) ? (data as Property[]) : null;
}

/* ─── Profil ───────────────────────────────────────────────────────────── */

/** Instantané du compte (cookie) remis à jour : photo ou nom changés depuis l'application ou un autre appareil. */
export async function refreshProfileAction(): Promise<boolean> {
  const { ok, data } = await authedFetch("/site/auth/me", { method: "GET" });
  if (!ok || !data?.id) return false;
  setProfile(data);
  revalidatePath("/", "layout");
  return true;
}

export async function saveProfileAction(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch("/site/auth/me", { method: "PATCH", body: JSON.stringify(payload) });
  if (!ok) return { ok: false, error: errMsg(data, "Enregistrement impossible.") };
  setProfile(data);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ─── Connexion & sécurité ─────────────────────────────────────────────── */

export async function setPasswordAction(input: { newPassword: string; currentPassword?: string; code?: string }): Promise<{ ok: boolean; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch("/site/auth/password", { method: "POST", body: JSON.stringify(input) });
  if (!ok) return { ok: false, error: errMsg(data, "Enregistrement impossible.") };
  setProfile(data);
  revalidatePath("/mon-espace/profil");
  return { ok: true };
}

/** Mot de passe oublié : code envoyé sur le numéro du compte. */
export async function sendPasswordCodeAction(): Promise<{ ok: boolean; error?: string; devCode?: string }> {
  const account = getSession();
  if (!account) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await siteRequestOtp(account.phone);
  return ok ? { ok: true, devCode: data?.devCode } : { ok: false, error: errMsg(data, "Envoi impossible. Réessayez.") };
}

export async function linkGoogleAction(credential: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch("/site/auth/google/link", { method: "POST", body: JSON.stringify({ credential }) });
  if (!ok) return { ok: false, error: errMsg(data, "Liaison Google impossible.") };
  setProfile(data);
  revalidatePath("/mon-espace/profil");
  return { ok: true };
}

export async function unlinkGoogleAction(): Promise<{ ok: boolean }> {
  const { ok, data } = await authedFetch("/site/auth/google/link", { method: "DELETE" });
  if (ok) { setProfile(data); revalidatePath("/mon-espace/profil"); }
  return { ok };
}

/* ─── Vérification du compte ───────────────────────────────────────────── */

export interface VerificationRequest {
  id: string; level: "identity" | "business"; docType: string; fullName: string; status: string; statusLabel: string;
  adminNote: string | null; createdAt: string; docExpiry: string | null; businessName: string | null;
}
export interface VerificationLevel {
  offered: boolean; verified: boolean; verifiedAt: string | null; expiresAt?: string | null; docTypes: string[]; last: VerificationRequest | null;
}
/** Délai pour s'identifier (décompte de la barre du haut). */
export interface VerificationDeadline {
  at: string; days: number; daysLeft: number; overdue: boolean; pending: boolean; action: "block_publish" | "remind";
}
export interface MyVerification {
  deadline?: VerificationDeadline | null;
  enabled: boolean; concerned: boolean; required: boolean; verified: boolean; verifiedAt: string | null;
  docTypes: string[]; intro: string; requireSelfie: boolean; requireDocNumber: boolean; phoneVerified: boolean;
  identity: VerificationLevel; business: VerificationLevel;
  last: VerificationRequest | null;
}

export async function getMyVerification(): Promise<MyVerification | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/verification", { method: "GET" });
  return ok ? data : null;
}

export async function submitVerificationAction(input: {
  level: "identity" | "business"; docType: string; fullName: string; docNumber?: string; docExpiry?: string; businessName?: string;
  front: string; back?: string; selfie?: string; note?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch("/site/me/verification", { method: "POST", body: JSON.stringify(input) });
  revalidatePath("/mon-espace/verification");
  return ok ? { ok: true } : { ok: false, error: errMsg(data, "Envoi impossible.") };
}

/** Mode test : résultat du paiement simulé d'une facture de test. Renvoie la page de retour. */
export async function testPayAction(id: string, result: "success" | "failed"): Promise<{ ok: boolean; next?: string; error?: string }> {
  if (!getSession()) return { ok: false, error: "Connectez-vous d'abord." };
  const { ok, data } = await authedFetch(`/site/me/invoices/${encodeURIComponent(id)}/test-pay`, { method: "POST", body: JSON.stringify({ result }) });
  if (!ok) return { ok: false, error: errMsg(data, "Simulation impossible.") };
  revalidatePath("/mon-espace", "layout");
  const back = data?.kind === "package" ? "/mon-espace/forfait" : data?.kind === "credits" ? "/mon-espace/publicite" : "/mon-espace/annonces";
  return { ok: true, next: `${back}?facture=${encodeURIComponent(id)}` };
}

/* ─── Publication par l'équipe Moboo (Studio) ──────────────────────────── */

export interface MyGrowth {
  mandate: { status: "pending" | "active" | "declared"; managerName: string; grantedAt: string | null; createdAt: string } | null;
  createdByTeam: boolean;
  report: {
    days: number; listings: number; teamListings: number;
    totals: { views: number; calls: number; whatsapp: number }; teamTotals: { views: number; calls: number; whatsapp: number };
    top: { id: string; title: string; team: boolean; views: number; calls: number; whatsapp: number }[];
  };
}

export async function getMyGrowth(): Promise<MyGrowth | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/growth", { method: "GET" });
  return ok ? data : null;
}

export async function growthAction(kind: "accept" | "confirm" | "revoke", token?: string): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await authedFetch(`/site/me/growth/${kind}`, { method: "POST", body: JSON.stringify({ token }) });
  revalidatePath("/mon-espace/mandat");
  return ok ? { ok: true } : { ok: false, error: errMsg(data, "Action impossible.") };
}

/* ─── Collaborations entre agents (co-listing) ──────────────────────────── */

export interface CoItem {
  token: string; status: "pending" | "accepted" | "rejected" | "stopped" | "expired"; role: "owner" | "co";
  property: { id: number; uuid: string; title: string; image: string | null; price: number; link: string } | null;
  partner: { name: string; photo: string | null; phone: string | null } | null;
  commission_owner_pct: number; commission_co_pct: number; duration_days: number; message: string | null;
  created_at: string; ends_at: string; share_url: string | null; my_link: string | null; stats: { views: number; contacts: number };
}

export async function getCoListings(): Promise<{ sent: CoItem[]; received: CoItem[] } | null> {
  if (!getSession()) return null;
  const { ok, data } = await authedFetch("/site/me/co-listings", { method: "GET" });
  return ok ? (data as { sent: CoItem[]; received: CoItem[] }) : null;
}

const coErr = (d: any) => d?.error?.message ?? d?.message ?? "Action impossible.";

/** Proposer une collaboration sur une de mes annonces : lien à partager au confrère. */
export async function proposeCoListingAction(input: { listingId: string; pct: number; days: number; message: string }) {
  const { ok, data } = await authedFetch("/site/me/co-listings", {
    method: "POST", body: JSON.stringify({ listingId: input.listingId, commission_owner_pct: input.pct, duration_days: input.days, message: input.message }),
  });
  revalidatePath("/mon-espace/collaborations");
  return ok ? { ok: true as const, shareUrl: String(data.share_url), expiresAt: String(data.expires_at) } : { ok: false as const, error: coErr(data) };
}

/** Accepter, refuser ou arrêter une collaboration. */
export async function coListingAction(token: string, what: "accept" | "reject" | "stop") {
  const { ok, data } = await authedFetch(`/site/me/co-listings/${encodeURIComponent(token)}/${what}`, { method: "POST", body: "{}" });
  revalidatePath("/mon-espace/collaborations");
  return ok ? { ok: true as const } : { ok: false as const, error: coErr(data), code: (data?.error?.error ?? data?.error) as string | undefined };
}
