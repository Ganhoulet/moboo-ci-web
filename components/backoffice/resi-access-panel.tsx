"use client";

import { loginText } from "@/lib/resi-login";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  activateResiAction, getResiPreview, sendAccessAction, setPasswordAction, verifyResiAction,
  type AccessChannel, type AccessSent, type ResiCheck, type ResiPreview,
} from "@/app/admin/backoffice-actions";

export interface ResiSummary {
  userId: string; email: string | null; hasPassword: boolean; lastLoginAt: string | null; via: string;
  organization: { id: string; name: string; residences: number } | null;
}

const CHANNELS: { key: AccessChannel; label: string }[] = [
  { key: "whatsapp", label: "WhatsApp" }, { key: "sms", label: "SMS" }, { key: "email", label: "E-mail" }, { key: "none", label: "Je l’envoie moi-même" },
];
const ACTION: Record<string, { label: string; cls: string }> = {
  create: { label: "À créer", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  move: { label: "À rattacher", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  already: { label: "Déjà présente", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  skip: { label: "Reste en annonce", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
};
const btn = "rounded-md px-3 py-1.5 text-sm font-semibold transition disabled:opacity-50";

export function ChannelSelect({ value, onChange, emailFake }: { value: AccessChannel; onChange: (c: AccessChannel) => void; emailFake: boolean }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as AccessChannel)} className="input text-sm">
      {CHANNELS.map((c) => <option key={c.key} value={c.key} disabled={c.key === "email" && emailFake}>{c.label}{c.key === "email" && emailFake ? " (e-mail fictif)" : ""}</option>)}
    </select>
  );
}

/** Résultat d'un envoi d'accès : envoyé ou non, texte du message, lien WhatsApp prêt à envoyer. */
export function AccessResult({ r }: { r: AccessSent }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-2 rounded-md bg-white p-3 text-sm ring-1 ring-slate-200">
      <p className={r.sent ? "font-semibold text-emerald-700" : "font-semibold text-amber-800"}>
        {r.sent ? `✓ Accès envoyé par ${r.channel === "sms" ? "SMS" : r.channel === "email" ? "e-mail" : "WhatsApp"}.` : "Message pas envoyé automatiquement : envoyez-le vous-même avec le bouton ci-dessous."}
      </p>
      <p className="text-xs text-muted">Identifiant : <strong>{loginText(r.login)}</strong> · lien valable {r.expiresInDays} jours, une seule fois.</p>
      <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 font-sans text-xs text-slate-700">{r.message}</pre>
      <div className="flex flex-wrap gap-2">
        <a href={r.waLink} target="_blank" rel="noopener" className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>Ouvrir dans WhatsApp</a>
        <button type="button" className={`${btn} border border-slate-300 text-slate-700 hover:bg-slate-50`}
          onClick={() => navigator.clipboard.writeText(r.message).then(() => setCopied(true))}>{copied ? "Copié ✓" : "Copier le message"}</button>
      </div>
    </div>
  );
}

function Checklist({ v }: { v: ResiCheck }) {
  return (
    <div className="space-y-1.5 rounded-md bg-white p-3 text-sm ring-1 ring-slate-200">
      <p className={"font-semibold " + (v.ok ? "text-emerald-700" : "text-amber-800")}>{v.ok ? "✓ Tout est en ordre" : "Vérification : points à reprendre"}</p>
      <ul className="space-y-1">
        {v.checks.map((c) => (
          <li key={c.label} className="flex justify-between gap-2"><span>{c.ok ? "✅" : "⚠️"} {c.label}</span><span className="text-right text-xs text-muted">{c.detail}</span></li>
        ))}
      </ul>
      {v.residences.length ? (
        <ul className="mt-2 divide-y divide-slate-100 border-t border-slate-100 pt-1 text-xs">
          {v.residences.map((r) => <li key={r.id} className="flex justify-between py-1"><span className="font-medium text-ink">{r.name}</span><span className="text-muted">{r.apartments} logement(s) · {r.photos} photo(s) · {r.online ? "en ligne" : "hors ligne"}</span></li>)}
        </ul>
      ) : null}
    </div>
  );
}

/** Mot de passe : le définir avec le client, ou lui envoyer un lien pour qu'il le choisisse. */
export function PasswordPanel({ id, hasPassword, emailFake, resiLinked, canManage }: { id: string; hasPassword: boolean; emailFake: boolean; resiLinked: boolean; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<null | "set" | "link">(null);
  const [pwd, setPwd] = useState("");
  const [channel, setChannel] = useState<AccessChannel>("whatsapp");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sent, setSent] = useState<AccessSent | null>(null);
  if (!canManage) return <p className="text-sm text-muted">{hasPassword ? "Mot de passe défini." : "Pas de mot de passe (connexion par code)."}</p>;

  return (
    <div className="space-y-2 text-sm">
      <p className="text-muted">{hasPassword ? "Mot de passe défini." : "Pas encore de mot de passe : connexion par code SMS seulement."}{resiLinked ? " Le même mot de passe sert sur Moboo Resi." : ""}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btn} border border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => { setMode(mode === "set" ? null : "set"); setMsg(null); }}>Définir…</button>
        <button type="button" className={`${btn} border border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => { setMode(mode === "link" ? null : "link"); setMsg(null); }}>Envoyer un lien…</button>
      </div>
      {mode === "set" ? (
        <form className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200" onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await setPasswordAction(id, pwd).catch(() => null);
            if (!r) return setMsg({ ok: false, text: "Pas de réponse du serveur (délai dépassé). L’action a peut-être abouti : rechargez la page, puis cliquez sur « Vérifier »." });
            setMsg(r.ok ? { ok: true, text: "Mot de passe enregistré. Communiquez-le au client de vive voix, puis invitez-le à le changer." } : { ok: false, text: r.error ?? "Erreur." });
            if (r.ok) { setPwd(""); setMode(null); router.refresh(); }
          });
        }}>
          <input type="text" minLength={8} required value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="8 caractères au moins" className="input text-sm" autoComplete="new-password" />
          <button disabled={pending} className={`${btn} bg-brand-700 text-white hover:bg-brand-800`}>Enregistrer</button>
        </form>
      ) : null}
      {mode === "link" ? (
        <div className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
          <p className="text-xs text-slate-600">Le client reçoit son identifiant et un lien (7 jours) pour choisir lui-même son mot de passe.</p>
          <ChannelSelect value={channel} onChange={setChannel} emailFake={emailFake} />
          <button type="button" disabled={pending} className={`${btn} bg-brand-700 text-white hover:bg-brand-800`} onClick={() => start(async () => {
            const r = await sendAccessAction(id, channel, resiLinked).catch(() => null);
            if (!r) return setMsg({ ok: false, text: "Pas de réponse du serveur (délai dépassé). L’action a peut-être abouti : rechargez la page, puis cliquez sur « Vérifier »." });
            if (r.ok && r.data) { setSent(r.data); setMode(null); setMsg(null); } else setMsg({ ok: false, text: r.error ?? "Envoi impossible." });
          })}>Envoyer</button>
        </div>
      ) : null}
      {sent ? <AccessResult r={sent} /> : null}
      {msg ? <p className={"font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null}
    </div>
  );
}

/** Activer sur Moboo Resi : aperçu (compte, organisation, meublés), validation, envoi des accès, vérification. */
export function ResiPanel({ id, resi, emailFake, canManage, phone }: { id: string; resi: ResiSummary | null; emailFake: boolean; canManage: boolean; phone: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [preview, setPreview] = useState<ResiPreview | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<AccessChannel>("whatsapp");
  const [done, setDone] = useState<{ text: string; errors: string[]; access: AccessSent | null; verification: ResiCheck } | null>(null);
  const [check, setCheck] = useState<ResiCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payout, setPayout] = useState({ method: "WAVE", number: "", name: "" });

  const load = () => start(async () => {
    setError(null); setDone(null); setCheck(null);
    const p = await getResiPreview(id).catch(() => null);
    if (!p) return setError("Aperçu impossible.");
    setPreview(p);
    setSelected(new Set(p.items.filter((i) => i.action === "create" || i.action === "move").map((i) => i.listingId)));
  });
  const activate = () => {
    if (!preview) return;
    const moving = preview.items.filter((i) => i.action === "move" && selected.has(i.listingId));
    const booked = moving.reduce((s, i) => s + (i.bookings ?? 0), 0);
    const text = moving.length
      ? `${moving.length} résidence(s) déjà dans Moboo Resi chez un autre compte seront rattachées à ce client${booked ? ` avec leurs ${booked} réservation(s) et leurs reversements à venir` : ""}. Continuer ?`
      : "Activer ce compte sur Moboo Resi ?";
    if (!window.confirm(text)) return;
    start(async () => {
      const ids = preview.items.filter((i) => i.action === "already" || selected.has(i.listingId)).map((i) => i.listingId);
      const r = await activateResiAction(id, channel, ids, !preview.organization.payoutNumber && payout.number.trim() ? payout : null).catch(() => null);
      if (!r) { setPreview(null); return setError("Pas de réponse du serveur (délai dépassé). L’action a peut-être abouti : rechargez la page, puis cliquez sur « Vérifier »."); }
      if (!r.ok || !r.data) return setError(r.error ?? "Activation impossible.");
      const d = r.data.result;
      setDone({
        text: `Activé : ${d.created} résidence(s) créée(s), ${d.moved} rattachée(s), ${d.already} déjà présente(s), ${d.reviews} avis repris.`,
        errors: d.errors ?? [],
        access: r.data.access, verification: r.data.verification,
      });
      setPreview(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-2 text-sm">
      {resi ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted">Statut</dt><dd className="font-semibold text-emerald-700">Relié ({resi.via === "resi-activation" ? "activé par l’équipe" : resi.via})</dd>
          <dt className="text-muted">Connexion</dt><dd>{phone}{resi.email ? ` ou ${resi.email}` : ""}</dd>
          <dt className="text-muted">Mot de passe</dt><dd>{resi.hasPassword ? "défini" : <span className="text-amber-700">pas encore choisi</span>}</dd>
          <dt className="text-muted">Espace</dt><dd>{resi.organization ? `${resi.organization.name} · ${resi.organization.residences} résidence(s)` : "aucun (pas propriétaire)"}</dd>
          <dt className="text-muted">Dernière connexion</dt><dd>{resi.lastLoginAt ? new Date(resi.lastLoginAt).toLocaleDateString("fr-FR") : "jamais"}</dd>
        </dl>
      ) : <p className="text-muted">Pas encore de compte Moboo Resi. L’activation crée son espace propriétaire et y range ses meublés publiés sur Moboo.ci (photos, avis et réservations gardés).</p>}

      {canManage ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} className={`${btn} bg-brand-700 text-white hover:bg-brand-800`} onClick={load}>
            {resi ? "Rapatrier ses nouveaux meublés…" : "Activer sur Moboo Resi…"}
          </button>
          {resi ? (
            <button type="button" disabled={pending} className={`${btn} border border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => start(async () => {
              const r = await verifyResiAction(id).catch(() => null);
              if (!r) return setError("Pas de réponse du serveur (délai dépassé). L’action a peut-être abouti : rechargez la page, puis cliquez sur « Vérifier ».");
              if (r.ok && r.data) setCheck(r.data); else setError(r.error ?? "Vérification impossible.");
            })}>Vérifier</button>
          ) : null}
        </div>
      ) : null}

      {preview ? (
        <div className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
          <p className="font-semibold text-ink">Aperçu avant activation</p>
          <p className="text-xs text-slate-600">Rien n’est encore fait : cliquez sur « Valider l’activation » en bas pour enregistrer.</p>
          <ul className="space-y-0.5 text-xs text-slate-700">
            <li>• Compte Moboo Resi : {preview.resiUser.status === "existing" ? `existant (${preview.resiUser.via})` : "créé"}</li>
            <li>• Espace propriétaire : {preview.organization.status === "existing" ? "existant" : "créé"} — <strong>{preview.organization.name}</strong></li>
            <li>• Identifiant : <strong>{preview.login.phone}</strong>{preview.login.email ? ` ou ${preview.login.email}` : ""}</li>
          </ul>
          {preview.warnings.map((w) => <p key={w} className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900 ring-1 ring-amber-200">{w}</p>)}
          {preview.items.length ? (
            <ul className="divide-y divide-slate-200 rounded bg-white ring-1 ring-slate-200">
              {preview.items.map((i) => {
                const pickable = i.action === "create" || i.action === "move";
                return (
                  <li key={i.listingId} className="flex items-start gap-2 px-2 py-1.5 text-xs">
                    <input type="checkbox" className="mt-0.5" disabled={!pickable} checked={pickable ? selected.has(i.listingId) : i.action === "already"}
                      onChange={(e) => { const n = new Set(selected); if (e.target.checked) n.add(i.listingId); else n.delete(i.listingId); setSelected(n); }} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{i.title}</span>
                      <span className="text-muted">{i.reason} · {i.photos} photo(s) · {i.reviews} avis</span>
                    </span>
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ring-1 ${ACTION[i.action].cls}`}>{ACTION[i.action].label}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {preview.organization.payoutNumber ? (
            <p className="text-xs text-slate-600">• Numéro de paiement déjà enregistré : <strong>{preview.organization.payoutNumber}</strong> (seul le propriétaire peut le changer)</p>
          ) : (
            <fieldset className="space-y-1 rounded bg-white p-2 ring-1 ring-slate-200">
              <legend className="px-1 text-xs font-semibold text-slate-600">Numéro de paiement (facultatif, nécessaire pour accepter les réservations)</legend>
              <div className="flex flex-wrap gap-1.5">
                <select value={payout.method} onChange={(e) => setPayout({ ...payout, method: e.target.value })} className="rounded border-slate-300 py-1 text-xs">
                  <option value="WAVE">Wave</option><option value="ORANGE_MONEY">Orange Money</option><option value="MTN_MOMO">MTN MoMo</option><option value="MOOV_MONEY">Moov Money</option>
                </select>
                <input value={payout.number} onChange={(e) => setPayout({ ...payout, number: e.target.value })} placeholder="07 00 00 00 00" inputMode="tel" className="w-36 rounded border-slate-300 py-1 text-xs" />
                <input value={payout.name} onChange={(e) => setPayout({ ...payout, name: e.target.value })} placeholder="Nom du titulaire" className="w-44 rounded border-slate-300 py-1 text-xs" />
              </div>
              <p className="text-[11px] text-muted">Le compte doit être au nom du propriétaire. Laissez vide si vous ne l’avez pas : il l’ajoutera dans Profil → Paiements.</p>
            </fieldset>
          )}
          <label className="block text-xs font-semibold text-slate-600">Envoyer les accès par
            <ChannelSelect value={channel} onChange={setChannel} emailFake={emailFake || !!preview.account.emailIssue} />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={pending || preview.blocked} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`} onClick={activate}>Valider l’activation</button>
            <button type="button" className={`${btn} text-slate-600 hover:bg-white`} onClick={() => setPreview(null)}>Annuler</button>
          </div>
        </div>
      ) : null}

      {done ? (
        <div className="space-y-2">
          <p className="font-semibold text-emerald-700">{done.text}</p>
          {done.errors.map((e) => <p key={e} className="rounded bg-red-50 px-2 py-1 text-xs text-red-700 ring-1 ring-red-200">Pas repris — {e}</p>)}
          {done.access ? <AccessResult r={done.access} /> : null}
          <Checklist v={done.verification} />
        </div>
      ) : null}
      {check ? <Checklist v={check} /> : null}
      {error ? <p className="font-medium text-red-600">{error}</p> : null}
    </div>
  );
}
