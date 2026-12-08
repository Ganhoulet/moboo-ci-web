"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  sendReviewRequestAction, sendReviewRequestTestAction,
  type ReviewRequestOverview, type ReviewRequestScope, type ReviewRequestStatus,
} from "@/app/admin/reservations/review-request-actions";

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" }) : "";

/**
 * Réservation terminée : date et canal de la demande d'avis, bouton « Envoyer la demande d'avis »
 * (renvoi possible). Rien à faire quand le client a déjà donné son avis.
 */
export function ReviewRequestButton({ bookingKey, scope = "admin", initial, compact = false }: { bookingKey: string; scope?: ReviewRequestScope; initial?: ReviewRequestStatus | null; compact?: boolean }) {
  const [st, setSt] = useState<ReviewRequestStatus | null>(initial ?? null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  if (st?.reviewed) return <p className="text-xs font-semibold text-emerald-700">★ Avis donné par le client</p>;
  const sent = st?.status === "sent" && !!st.sentAt;
  const send = () => {
    if (sent && !window.confirm("Le client a déjà reçu une demande d’avis. La renvoyer ?")) return;
    start(async () => {
      const r = await sendReviewRequestAction(bookingKey, scope);
      if (r.ok && r.status) { setSt(r.status); setMsg({ ok: true, text: `Demande envoyée par ${r.status.channelLabel ?? "message"}.` }); }
      else setMsg({ ok: false, text: r.error ?? "Envoi impossible." });
    });
  };
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      {sent ? (
        <p className="text-xs text-slate-600">
          Demande d’avis envoyée le {when(st!.sentAt)} par {st!.channelLabel ?? "message"}
          {st!.sentCount > 1 ? ` (${st!.sentCount} envois)` : ""}{st!.manual && st!.sentBy ? ` · par ${st!.sentBy}` : st!.manual ? " · par l’équipe" : " · automatique"}
        </p>
      ) : st?.status === "failed" ? (
        <p className="text-xs font-semibold text-amber-700">Demande d’avis non partie (client injoignable).</p>
      ) : null}
      <button type="button" disabled={pending} onClick={send}
        className={"rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 " + (sent ? "text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50" : "bg-amber-500 text-white hover:bg-amber-600")}>
        {pending ? "Envoi…" : sent ? "Renvoyer la demande d’avis" : "★ Envoyer la demande d’avis"}
      </button>
      {msg ? <p className={"text-xs font-semibold " + (msg.ok ? "text-emerald-700" : "text-rose-700")} role="status">{msg.text}</p> : null}
    </div>
  );
}

const Dot = ({ on, label }: { on: boolean; label: string }) => (
  <span className={"rounded-full px-2.5 py-0.5 text-xs font-semibold " + (on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500")}>{label} : {on ? "branché" : "non branché"}</span>
);

/** Réservations → « Demandes d'avis » : réglage en cours, canaux branchés, envoi de test. */
export function ReviewRequestPanel({ overview }: { overview: ReviewRequestOverview }) {
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<"stay" | "event">("stay");
  const [msg, setMsg] = useState<{ ok: boolean; text: string; link?: string } | null>(null);
  const [pending, start] = useTransition();
  const o = overview;
  return (
    <details className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
      <summary className="cursor-pointer list-none px-4 py-3 text-sm">
        <span className="font-bold text-ink">★ Demandes d’avis après le séjour ou l’événement</span>{" "}
        <span className={"ml-1 rounded-full px-2.5 py-0.5 text-xs font-bold " + (o.enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700")}>{o.enabled ? `Activées · ${o.delayHours} h après la fin` : "Désactivées"}</span>
        <span className="ml-2 text-xs text-muted">30 derniers jours : {o.last30.sent} envoyée{o.last30.sent > 1 ? "s" : ""}, {o.last30.reviewed} avis reçu{o.last30.reviewed > 1 ? "s" : ""} par ce lien</span>
      </summary>
      <div className="space-y-3 border-t border-slate-100 px-4 py-3 text-sm">
        <p className="text-slate-700">
          Le client reçoit une invitation à noter l’établissement {o.delayHours} h après la fin : par e-mail s’il en a un, sinon par WhatsApp, puis par SMS en secours.
          Le lien ouvre directement le formulaire, sans connexion, pendant {o.tokenDays} jours. Jamais deux envois automatiques pour la même réservation.
        </p>
        <div className="flex flex-wrap gap-2"><Dot on={o.channels.email} label="E-mail" /><Dot on={o.channels.whatsapp} label="WhatsApp" /><Dot on={o.channels.sms} label="SMS" /></div>
        <p className="text-xs text-muted">
          Marche/arrêt et délai : <Link href="/admin/reglages/disputes" className="font-semibold text-brand-800 underline">Réglages › Réservations et litiges</Link>.
          Texte de l’e-mail : <Link href="/admin/reglages/email_guest_review" className="font-semibold text-brand-800 underline">modèle « Invitation à noter »</Link>.
        </p>
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await sendReviewRequestTestAction(to.trim(), kind);
            setMsg(r.ok ? { ok: true, text: `Message d’essai envoyé (${(r.results ?? []).filter((x) => x.ok).map((x) => x.label).join(", ")}).`, link: r.link } : { ok: false, text: r.error ?? "Envoi impossible." });
          });
        }}>
          <label className="sr-only" htmlFor="rr-test-to">E-mail ou numéro pour l’essai</label>
          <input id="rr-test-to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Votre e-mail ou votre numéro" className="w-64 rounded-md border-slate-300 text-sm" />
          <select value={kind} onChange={(e) => setKind(e.target.value as "stay" | "event")} className="rounded-md border-slate-300 text-sm" aria-label="Type de lieu">
            <option value="stay">Meublé</option><option value="event">Espace</option>
          </select>
          <button disabled={pending || to.trim().length < 6} className="rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Envoi…" : "Envoyer un essai"}</button>
        </form>
        {msg ? <p className={"text-sm font-semibold " + (msg.ok ? "text-emerald-700" : "text-rose-700")} role="status">{msg.text}{msg.link ? <> Lien d’exemple : <a href={msg.link} target="_blank" rel="noreferrer" className="break-all font-normal underline">{msg.link}</a></> : null}</p> : null}
      </div>
    </details>
  );
}
