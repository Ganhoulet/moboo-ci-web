"use client";

import { useState, useTransition } from "react";
import { getProInvites, sendProInviteAction, type ProInviteOverview, type ProInviteScope } from "@/app/pro-reviews-actions";

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" }) : "";

/**
 * « Inviter un client à me noter » (espace du pro) ou « à noter ce professionnel » (équipe Moboo) :
 * nom, téléphone ou e-mail, canal au choix. Le client reçoit un lien qui ouvre le formulaire sans connexion.
 */
export function InviteClientForm({ scope, initial, fixedRef }: { scope: ProInviteScope; initial: ProInviteOverview | null; fixedRef?: string }) {
  const team = scope !== "me";
  const [data, setData] = useState<ProInviteOverview | null>(initial);
  const [ref, setRef] = useState(fixedRef ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ch = data?.channels ?? { email: false, whatsapp: false, sms: false };
  const options = [
    { v: "", l: "Automatique (e-mail, sinon WhatsApp, sinon SMS)", on: true },
    { v: "email", l: "E-mail", on: ch.email }, { v: "whatsapp", l: "WhatsApp", on: ch.whatsapp }, { v: "sms", l: "SMS", on: ch.sms },
  ];
  const cleanRef = ref.trim().replace(/^https?:\/\/[^/]+\/pro\//i, "").replace(/[?#].*$/, "");

  return (
    <div className="space-y-4">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        if (team && !cleanRef) { setMsg({ ok: false, text: "Indiquez le professionnel (son identifiant ou l’adresse de sa page)." }); return; }
        if (!phone.trim() && !email.trim()) { setMsg({ ok: false, text: "Indiquez le téléphone ou l’e-mail du client." }); return; }
        start(async () => {
          const r = await sendProInviteAction(scope, { ...(team ? { ref: cleanRef } : {}), name, phone: phone || undefined, email: email || undefined, channel: channel || undefined });
          if (r.ok) {
            setMsg({ ok: true, text: `Invitation envoyée par ${r.channelLabel ?? "message"}${r.certified ? "" : ". Ce client n’a pas de demande enregistrée sur Moboo : son avis sera vérifié par l’équipe avant publication"}.` });
            if (r.list) setData(r.list);
            setName(""); setPhone(""); setEmail("");
          } else setMsg({ ok: false, text: r.error ?? "Invitation non envoyée." });
        });
      }}>
        {team && !fixedRef ? (
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold text-ink">Professionnel à noter</span>
            <div className="mt-1 flex gap-2">
              <input className="input" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Identifiant ou adresse de la page (ex. moboo.ci/pro/kouame)" />
              <button type="button" disabled={pending || !cleanRef} className="shrink-0 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                onClick={() => start(async () => { const d = await getProInvites(scope, cleanRef); if (d?.pro) { setData(d); setMsg(null); } else setMsg({ ok: false, text: "Professionnel introuvable." }); })}>Voir ses invitations</button>
            </div>
          </label>
        ) : null}
        <label className="block">
          <span className="text-sm font-semibold text-ink">Nom du client</span>
          <input className="input mt-1" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Awa Koné" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">Téléphone (WhatsApp)</span>
          <input className="input mt-1" inputMode="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07 00 00 00 00" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">E-mail <span className="font-normal text-muted">(facultatif)</span></span>
          <input className="input mt-1" type="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@exemple.ci" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">Envoyer par</span>
          <select className="input mt-1" value={channel} onChange={(e) => setChannel(e.target.value)}>
            {options.map((o) => <option key={o.v} value={o.v} disabled={!o.on}>{o.l}{o.on ? "" : " (non branché)"}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <button disabled={pending} className="btn-primary bg-brand-800 hover:bg-brand-900 disabled:opacity-50">{pending ? "Envoi…" : "★ Envoyer l’invitation"}</button>
          {msg ? <p className={"mt-2 text-sm font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")} role="status">{msg.text}</p> : null}
        </div>
      </form>

      {data?.items?.length ? (
        <div>
          <p className="text-sm font-semibold text-ink">Invitations envoyées{data.pro && team ? ` pour ${data.pro.nom}` : ""}</p>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {data.items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                <span className="font-medium text-ink">{i.client}</span>
                <span className="text-xs text-slate-600">
                  {i.reviewed ? <span className="font-semibold text-emerald-700">★ Avis donné</span>
                    : i.status === "sent" ? <>Envoyée le {when(i.sentAt)} par {i.channelLabel ?? "message"}{i.sentCount > 1 ? ` (${i.sentCount} envois)` : ""}{i.auto ? " · automatique" : i.sentBy ? ` · par ${i.sentBy}` : ""}</>
                    : <span className="font-semibold text-amber-700">Non partie (client injoignable)</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
