"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { confirmBookingCode, sendBookingCode } from "@/app/reserver/compte-actions";
import { otpDigits } from "@/lib/otp";

const VIA: Record<string, string> = { whatsapp: "sur WhatsApp", sms: "par SMS", email: "par e-mail" };

/**
 * Compte créé pendant la réservation, avec le nom et le numéro déjà saisis : le client reçoit un
 * code sur ce numéro, le tape, et c'est tout (ni mot de passe, ni e-mail). Le code prouve que le
 * numéro est bien le sien : personne ne peut voir la réservation d'un autre. Numéro déjà inscrit : connexion.
 * Placé dans un formulaire : pas de <form> ici.
 */
export function BookingAccount({ name, phone, auto = false, intro, onDone }: {
  name: () => string; phone: () => string;
  /** Envoyer le code tout de suite (le client vient d'appuyer sur « Demander à réserver »). */
  auto?: boolean;
  intro: string; onDone: () => void;
}) {
  const path = usePathname() || "/";
  const [sentTo, setSentTo] = useState<{ phone: string; via: string; devCode?: string } | null>(null);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [needEmail, setNeedEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const started = useRef(false);

  const send = async () => {
    setBusy(true); setError(null);
    const r = await sendBookingCode({ phone: phone(), email: email || undefined }).catch(() => ({ ok: false as const, error: "Service indisponible. Réessayez plus tard.", needEmail: false }));
    setBusy(false);
    if (!r.ok) { setNeedEmail(!!r.needEmail); setError(r.error); return; }
    setNeedEmail(false); setCode(""); setWait(45);
    setSentTo({ phone: phone(), via: VIA[r.channel] ?? "", devCode: r.devCode });
  };
  const confirm = async (value: string) => {
    if (value.length !== 6 || !sentTo || busy) return;
    setBusy(true); setError(null);
    const r = await confirmBookingCode({ phone: sentTo.phone, name: name(), code: value, next: path }).catch(() => ({ ok: false as const, error: "Service indisponible. Réessayez plus tard." }));
    if (!r.ok) { setBusy(false); setCode(""); setError(r.error); return; }
    if (r.redirectTo) { window.location.assign(r.redirectTo); return; }
    onDone();
  };

  useEffect(() => {
    if (auto && !started.current) { started.current = true; void send(); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  return (
    <div className="mt-3 grid gap-3 rounded-xl bg-brand-50 p-4 text-left text-sm text-ink ring-1 ring-brand-100"
      onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); e.stopPropagation(); if (sentTo) void confirm(code); else void send(); } }}>
      <p className="font-semibold">{sentTo ? "Entrez le code reçu" : "Votre compte, avec votre numéro"}</p>
      <p className="text-slate-600">
        {sentTo ? <>Code à 6 chiffres envoyé {sentTo.via} au <span className="font-semibold text-ink">{sentTo.phone}</span>. Votre compte est créé avec ce numéro, sans mot de passe.</> : intro}
      </p>
      {sentTo ? (
        <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6 chiffres" aria-label="Code reçu" autoFocus disabled={busy}
          value={code} onChange={(e) => { const v = otpDigits(e.target.value); setCode(v); if (v.length === 6) void confirm(v); }}
          className="input bg-white text-center text-lg font-bold tracking-[0.4em]" />
      ) : null}
      {sentTo?.devCode ? <p className="text-xs text-muted">Code d’essai : {sentTo.devCode}</p> : null}
      {needEmail ? (
        <label className="font-semibold">Votre e-mail, pour recevoir le code
          <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1 bg-white" />
        </label>
      ) : null}
      {error ? <p role="alert" className="font-medium text-red-600">{error}</p> : null}
      {sentTo ? (
        <button type="button" disabled={busy || wait > 0} onClick={() => void send()} className="justify-self-start font-semibold text-brand-800 hover:underline disabled:text-muted disabled:no-underline">
          {busy ? "Un instant…" : wait > 0 ? `Renvoyer le code dans ${wait} s` : "Renvoyer le code"}
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={() => void send()} className="btn-primary w-full bg-brand-800 hover:bg-brand-900 disabled:opacity-60">{busy ? "Envoi du code…" : "Recevoir mon code"}</button>
      )}
      <Link href={`/compte?next=${encodeURIComponent(path)}`} className="text-xs font-semibold text-muted hover:underline">J’ai déjà un compte : me connecter autrement</Link>
    </div>
  );
}

/** Dans un formulaire de réservation : code confirmé → la même demande repart toute seule. */
export function AccountToBook({ nameField = "guestName", phoneField = "guestPhone" }: { nameField?: string; phoneField?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const read = (k: string) => {
    const el = box.current?.closest("form")?.elements.namedItem(k);
    return el instanceof HTMLInputElement ? el.value.trim() : "";
  };
  return (
    <div ref={box}>
      <BookingAccount auto name={() => read(nameField)} phone={() => read(phoneField)}
        intro="Un code va être envoyé sur votre numéro : il crée votre compte et envoie votre demande."
        onDone={() => box.current?.closest("form")?.requestSubmit()} />
    </div>
  );
}

/** Après l'envoi : suite des étapes, et compte proposé à qui a réservé sans se connecter. */
export function BookingDone({ message, account }: {
  message: string;
  /** Réservé sans compte : nom et numéro donnés, pour créer le compte d'un seul code. */
  account?: { name: string; phone: string } | null;
}) {
  const [created, setCreated] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // Le formulaire, plus long, vient de disparaître : on ramène la confirmation sous les yeux.
  useEffect(() => { card.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, []);
  return (
    <div ref={card} role="status" className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-green-600 text-white">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <p className="mt-3 font-semibold text-ink">{message}</p>
      <ol className="mt-4 grid gap-1.5 text-left text-sm text-slate-700">
        <li>1. Le propriétaire répond à votre demande.</li>
        <li>2. Vous payez depuis « Mes réservations ».</li>
        <li>3. Vous recevez aussitôt l’adresse exacte, l’itinéraire et votre code d’arrivée.</li>
      </ol>
      {account && !created ? (
        <BookingAccount name={() => account.name} phone={() => account.phone} onDone={() => setCreated(true)}
          intro={`Créez votre compte avec le ${account.phone} pour suivre la réponse, payer et retrouver l’itinéraire. Un code suffit, sans mot de passe.`} />
      ) : (
        <>
          {created ? <p className="mt-3 text-sm font-semibold text-green-700">Votre compte est prêt.</p> : null}
          <Link href="/mon-espace/reservations" className="mt-4 inline-block rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-900">Suivre ma réservation</Link>
        </>
      )}
    </div>
  );
}
