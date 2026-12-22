"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitEventReservation, type ReserveState } from "@/app/reserver/actions";
import { LoginToBook } from "@/components/login-to-book";
import { useBookingContact } from "./use-booking-contact";
import { useLiveOccupied } from "./use-live-occupied";
import { AvailabilityCalendar, type CalendarSelection } from "./availability-calendar";
import { API_URL, formatXOF, type OccupiedRange } from "@/lib/api";

const EVENTS = ["mariage", "anniversaire", "conférence", "séminaire", "réception", "autre"];
/** Bureau, coworking, salle de réunion. */
const WORK = ["travail", "réunion", "formation", "séminaire", "conférence", "autre"];

type CreneauKey = "matinee" | "apres_midi" | "soiree" | "journee";
interface OptionPayante { id: string; nom: string; prix: number; unite: "forfait" | "par_invite"; description: string | null }
interface Slots {
  creneaux: { key: CreneauKey; label: string; debut: string; fin: string }[]; days: Record<string, { pris: CreneauKey[]; full: boolean }>; options?: OptionPayante[];
  /** Horaires propres à certains jours de la semaine (« 0 » = dimanche) : salle fermée ou heures différentes. */
  parJour?: Record<string, { ferme: boolean; creneaux: { key: CreneauKey; debut: string; fin: string }[] }>;
}
interface Devis { total: number; lignes: { label: string; montant: number }[]; disponible: boolean; start: string; end: string }
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

function SubmitBtn({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={disabled || pending} className="btn-primary w-full bg-accent-600 hover:bg-accent-700 disabled:opacity-50">
      {pending ? "Envoi…" : "Demander à réserver"}
    </button>
  );
}

export function EspaceBooking({
  espaceId,
  occupied,
  fromPrice,
  depositPercent = 30,
  mode = "MOBOO",
  canChooseMoboo = false,
  soldeDaysBefore = 7,
  travail = false,
  capaciteMax,
}: {
  espaceId: string;
  occupied: OccupiedRange[];
  fromPrice?: number | null;
  depositPercent?: number;
  mode?: "DIRECT" | "MOBOO";
  canChooseMoboo?: boolean;
  soldeDaysBefore?: number;
  /** Lieu de travail : motifs et mots adaptés. */
  travail?: boolean;
  capaciteMax?: number | null;
}) {
  // Mode « reste au propriétaire » : le client peut préférer tout payer par Moboo (si la salle le permet).
  const [paiement, setPaiement] = useState<"direct" | "moboo">("direct");
  const direct = mode === "DIRECT" && paiement === "direct";
  const [sel, setSel] = useState<CalendarSelection>({ checkIn: null, checkOut: null, nights: 0 });
  // Calendrier en direct : réservations Moboo Event, site et application.
  const liveOcc = useLiveOccupied("esp", { [espaceId]: occupied })[espaceId] ?? occupied;
  const [state, action] = useFormState<ReserveState, FormData>(submitEventReservation, null);
  const contact = useBookingContact();

  // Lot 2 : réservation par créneau (matinée, après-midi, soirée, journée) avec prix calculé.
  const [slots, setSlots] = useState<Slots | null>(null);
  const [options, setOptions] = useState<string[]>([]); // lot 3 : options payantes cochées
  const [creneau, setCreneau] = useState<CreneauKey | null>(null);
  const [invites, setInvites] = useState(Math.min(travail ? 1 : 50, capaciteMax || 50));
  const [devis, setDevis] = useState<Devis | null>(null);
  const [devisErr, setDevisErr] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${API_URL}/marketplace/espaces/${encodeURIComponent(espaceId)}/creneaux`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)).then((d) => setSlots(d && Array.isArray(d.creneaux) ? d : null)).catch(() => setSlots(null));
  }, [espaceId, JSON.stringify(liveOcc)]); // eslint-disable-line react-hooks/exhaustive-deps
  const parCreneau = !!slots?.creneaux.length;
  const day = sel.checkIn;
  const nbJours = creneau === "journee" && sel.checkOut ? Math.max(1, sel.nights) : 1;
  const prisCeJour = (day && slots?.days[day]?.pris) || [];
  const jourParticulier = day ? slots?.parJour?.[String(new Date(`${day}T00:00:00Z`).getUTCDay())] : undefined;
  const heuresDuJour = (c: { key: CreneauKey; debut: string; fin: string }) => jourParticulier?.creneaux.find((x) => x.key === c.key) ?? c;
  const fullDays = useMemo<OccupiedRange[]>(
    () => Object.entries(slots?.days ?? {}).filter(([, v]) => v.full).map(([d]) => ({ from: d, to: nextDay(d) })),
    [slots],
  );
  useEffect(() => { if (creneau && prisCeJour.includes(creneau)) setCreneau(null); }, [day, slots]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setDevis(null); setDevisErr(null);
    if (!parCreneau || !day || !creneau) return;
    const t = setTimeout(() => {
      const q = new URLSearchParams({ date: day, creneau, jours: String(nbJours), invites: String(invites || 1) });
      if (options.length) q.set("options", options.join(","));
      fetch(`${API_URL}/marketplace/espaces/${encodeURIComponent(espaceId)}/devis?${q}`, { cache: "no-store" })
        .then(async (r) => { const d = await r.json().catch(() => null); if (r.ok) setDevis(d); else setDevisErr(d?.message || "Prix indisponible."); })
        .catch(() => setDevisErr("Prix indisponible."));
    }, 300);
    return () => clearTimeout(t);
  }, [parCreneau, day, creneau, nbJours, invites, espaceId, options]);

  const ready = parCreneau ? !!(day && creneau && devis?.disponible) : !!(sel.checkIn && sel.checkOut);

  if (state?.ok) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-green-600 text-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <p className="mt-3 font-semibold text-ink">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <input type="hidden" name="espaceId" value={espaceId} />
      <input type="hidden" name="dateDebut" value={sel.checkIn ?? ""} />
      <input type="hidden" name="dateFin" value={parCreneau ? sel.checkIn ?? "" : sel.checkOut ?? ""} />
      {parCreneau ? <input type="hidden" name="creneau" value={creneau ?? ""} /> : null}
      {parCreneau ? <input type="hidden" name="nbJours" value={nbJours} /> : null}
      {parCreneau ? options.map((o) => <input key={o} type="hidden" name="options" value={o} />) : null}

      {fromPrice ? (
        <div className="mb-3 flex items-baseline gap-1">
          <span className="text-sm text-muted">À partir de</span>
          <span className="text-2xl font-extrabold text-ink">{formatXOF(fromPrice)}</span>
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 p-3">
        <AvailabilityCalendar occupied={parCreneau ? fullDays : liveOcc} onChange={setSel}
          labels={parCreneau ? { start: travail ? "Choisissez la date" : "Choisissez la date de l’événement", end: "Date choisie · pour une journée sur plusieurs jours, touchez aussi le dernier jour", range: (n) => `Du premier au dernier jour : ${n} jour${n > 1 ? "s" : ""}` } : undefined} />
      </div>

      {parCreneau ? (
        <div className="mt-4">
          <p className="text-sm font-semibold text-ink">{day ? "Choisissez le créneau" : "Choisissez d’abord une date"}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {slots!.creneaux.map((c) => {
              const pris = prisCeJour.includes(c.key);
              const on = creneau === c.key;
              return (
                <button key={c.key} type="button" disabled={!day || pris} onClick={() => setCreneau(c.key)}
                  className={"rounded-xl px-3 py-2 text-left text-sm ring-1 disabled:opacity-40 " + (on ? "bg-accent-600 text-white ring-accent-600" : "bg-white text-ink ring-slate-300 hover:bg-slate-50")}>
                  <span className="block font-semibold">{c.label}</span>
                  <span className={"block text-xs " + (on ? "text-white/90" : "text-muted")}>{jourParticulier?.ferme ? "Salle fermée ce jour-là" : pris ? "Déjà réservé" : `${heuresDuJour(c).debut} – ${heuresDuJour(c).fin}`}</span>
                </button>
              );
            })}
          </div>
          {creneau === "journee" ? <p className="mt-1 text-xs text-muted">Plusieurs jours ? Choisissez aussi la date de fin dans le calendrier.</p> : null}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3">
        {parCreneau && slots?.options?.length ? (
          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold text-ink">Options proposées par la salle</legend>
            <div className="grid gap-2">
              {slots.options.map((o) => (
                <label key={o.id} className="flex cursor-pointer items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-1" checked={options.includes(o.id)}
                    onChange={(e) => setOptions((cur) => (e.target.checked ? [...cur, o.id] : cur.filter((x) => x !== o.id)))} />
                  <span className="flex-1">
                    <span className="font-semibold text-ink">{o.nom}</span>
                    <span className="whitespace-nowrap text-muted"> · {formatXOF(o.prix)}{o.unite === "par_invite" ? " par invité" : ""}</span>
                    {o.description ? <span className="block text-xs text-muted">{o.description}</span> : null}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <label className="text-sm font-semibold text-ink">
          {travail ? "Motif de la réservation" : "Type d'événement"}
          <select name="typeEvenement" defaultValue={travail ? "travail" : "mariage"} className="input mt-1">
            {(travail ? WORK : EVENTS).map((e) => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
          </select>
        </label>
        <input name="nomEvenement" placeholder={travail ? "Entreprise ou objet (optionnel)" : "Nom de l'événement (optionnel)"} className="input" />
        <input name="nbInvites" type="number" min={1} max={capaciteMax || undefined} value={invites} onChange={(e) => setInvites(Number(e.target.value) || 0)} placeholder={travail ? "Nombre de personnes" : "Nombre d'invités"} className="input" aria-label={travail ? "Nombre de personnes" : "Nombre d'invités"} />
        <input ref={contact.name} name="guestName" required placeholder="Votre nom" className="input" />
        <input ref={contact.phone} name="guestPhone" required inputMode="tel" placeholder="Téléphone" className="input" />
        <input name="guestEmail" type="email" inputMode="email" autoComplete="email" placeholder="E-mail (facultatif, pour la confirmation)" className="input" aria-label="E-mail pour recevoir la confirmation" />
      </div>

      {devis ? (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
          {devis.lignes.map((l) => (
            <div key={l.label} className="flex justify-between gap-3"><span className="text-slate-600">{l.label}</span><span className="whitespace-nowrap font-semibold text-ink">{formatXOF(l.montant)}</span></div>
          ))}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base"><span className="font-bold text-ink">Total</span><span className="font-extrabold text-ink">{formatXOF(devis.total)}</span></div>
          {!devis.disponible ? <p className="mt-1 font-semibold text-red-600">Ce créneau vient d’être réservé : choisissez-en un autre.</p> : null}
        </div>
      ) : devisErr ? <p className="mt-3 text-sm font-medium text-red-600">{devisErr}</p> : null}

      {state && !state.ok && state.loginRequired ? <LoginToBook message={state.message} /> : null}
      {state && !state.ok && !state.loginRequired ? <p className="mt-2 text-sm font-medium text-red-600">{state.message}</p> : null}

      {mode === "DIRECT" && canChooseMoboo ? (
        <fieldset className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
          <legend className="px-1 font-semibold text-ink">Comment payer ?</legend>
          <label className="flex items-start gap-2">
            <input type="radio" name="paiement" value="direct" className="mt-1" checked={paiement === "direct"} onChange={() => setPaiement("direct")} />
            <span><span className="font-semibold text-ink">{depositPercent} % d’acompte en ligne</span>, le reste au propriétaire après la visite</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="radio" name="paiement" value="moboo" className="mt-1" checked={paiement === "moboo"} onChange={() => setPaiement("moboo")} />
            <span><span className="font-semibold text-ink">Tout payer par Moboo</span> : acompte, puis solde en ligne {soldeDaysBefore} jours avant</span>
          </label>
        </fieldset>
      ) : null}

      <div className="mt-4">
        <SubmitBtn disabled={!ready} />
      </div>
      <p className="mt-3 text-xs text-muted">
        {direct
          ? `Le propriétaire confirme la date et le prix. Vous payez ensuite ${depositPercent} % en ligne pour bloquer la date, gardés par Moboo. Après la visite : salle non conforme à l’annonce = acompte remboursé à 100 % ; sinon vous payez le reste directement au propriétaire. Aucun débit avant confirmation.`
          : `Le propriétaire confirme la date et le prix. Vous payez ensuite ${depositPercent} % en ligne pour bloquer la date, le solde quelques jours avant ; l’argent est gardé par Moboo jusqu’après l’événement. Aucun débit avant confirmation.`}
      </p>
    </form>
  );
}
