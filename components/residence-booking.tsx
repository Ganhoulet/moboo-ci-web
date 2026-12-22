"use client";

import { nightlyFor, type PricingRule } from "@/lib/pricing-rules";
import type { Formula } from "@/lib/formulas";
import { BeneficiaryFields } from "@/components/beneficiary-fields";
import { useMemo, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitReservation, type ReserveState } from "@/app/reserver/actions";
import { BookingStages, type BookingFlow } from "@/components/booking-stages";
import { LoginToBook } from "@/components/login-to-book";
import { useBookingContact } from "./use-booking-contact";
import { useLiveOccupied } from "./use-live-occupied";
import { AvailabilityCalendar, type CalendarSelection } from "./availability-calendar";
import { formatXOF, type OccupiedRange } from "@/lib/api";

export type BookableApt = { id: string; type: string; nightlyPrice: number; pricingRules?: PricingRule[]; formulas?: Formula[] };

/** Modèle et textes du bloc de réservation (back-office → Réglages → Formulaire de réservation). */
export interface BookingLook {
  template: "classic" | "availability" | "express"; buttonText: string; buttonColor: string; note: string;
  arrivalLabel: string; departureLabel: string; guestsLabel: string;
  /** Déroulement : tout sur une page, ou étape par étape (meublés / espaces). */
  stayFlow?: BookingFlow; eventFlow?: BookingFlow;
}
export const DEFAULT_LOOK: BookingLook = {
  template: "classic", buttonText: "Réserver", buttonColor: "#ea580c", note: "Aucun paiement avant la confirmation de l’hôte",
  arrivalLabel: "Arrivée", departureLabel: "Départ", guestsLabel: "Voyageurs",
};

const SAFE_COLOR = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const WEEK = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const MONTH = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
function shortDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEK[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`;
}
/** Aucune nuit occupée entre l'arrivée (incluse) et le départ (exclu). */
function rangeFree(occ: OccupiedRange[], from: string, to: string) {
  for (let d = from; d < to; d = addDays(d, 1)) if (occ.some((r) => d >= r.from && d < r.to)) return false;
  return true;
}

function SubmitBtn({ disabled, look }: { disabled: boolean; look: BookingLook }) {
  const { pending } = useFormStatus();
  const color = SAFE_COLOR.test(look.buttonColor) ? look.buttonColor : DEFAULT_LOOK.buttonColor;
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      style={{ backgroundColor: color }}
      className="btn-primary h-12 w-full text-base hover:brightness-95 disabled:opacity-50"
    >
      {pending ? "Envoi…" : look.buttonText || DEFAULT_LOOK.buttonText}
    </button>
  );
}

export function ResidenceBooking({
  apartments,
  occupiedByApt,
  depositPercent = 30,
  look = DEFAULT_LOOK,
}: {
  apartments: BookableApt[];
  occupiedByApt: Record<string, OccupiedRange[]>;
  depositPercent?: number;
  look?: BookingLook;
}) {
  const steps = look.stayFlow === "steps";
  const [aptId, setAptId] = useState(apartments[0]?.id ?? "");
  // Calendrier en direct : réservations Moboo Resi, site et application.
  const liveOcc = useLiveOccupied("apt", occupiedByApt);
  const [sel, setSel] = useState<CalendarSelection>({ checkIn: null, checkOut: null, nights: 0 });
  const [calendarOpen, setCalendarOpen] = useState(steps || look.template !== "classic");
  const [state, action] = useFormState<ReserveState, FormData>(submitReservation, null);
  const contact = useBookingContact();

  const apt = apartments.find((a) => a.id === aptId);
  const occ = liveOcc[aptId] ?? [];
  const free = !!(sel.checkIn && sel.checkOut && rangeFree(occ, sel.checkIn, sel.checkOut));
  // Formule choisie : journée ou demi-journée (prix fixe, une date), ou nuitée (par défaut).
  const [formulaId, setFormulaId] = useState("");
  const formulas = apt?.formulas ?? [];
  const formula = formulas.find((f) => f.id === formulaId) ?? null;
  const dayUse = formula?.mode === "DAY";
  const nightly = !apt ? { price: 0, from: null } : formula ? { price: formula.price, from: null } : nightlyFor(apt.nightlyPrice, apt.pricingRules, sel.nights);
  const total = apt && sel.nights ? nightly.price * (dayUse ? 1 : sel.nights) : 0;
  const NO_DATES: CalendarSelection = { checkIn: null, checkOut: null, nights: 0 };
  const chooseFormula = (id: string) => {
    const next = formulas.find((f) => f.id === id);
    // Passer de la nuitée à la journée change le calendrier : on repart d'une date vide.
    if ((next?.mode === "DAY") !== dayUse) setSel(NO_DATES);
    setFormulaId(id);
  };
  const deposit = Math.round((total * depositPercent) / 100);
  const ready = !!(aptId && free);
  const guests = look.guestsLabel || DEFAULT_LOOK.guestsLabel;
  const pickDates = (s: CalendarSelection) => { setSel(s); if (!steps && look.template === "classic" && s.checkOut) setCalendarOpen(false); };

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

  const priceLine = apt ? (
    <div className="flex items-baseline gap-1">
      <span className="font-display text-2xl font-extrabold text-ink">{formatXOF(formula ? formula.price : apt.nightlyPrice)}</span>
      <span className="text-sm text-muted">{dayUse ? `· ${formula!.name}` : "/ nuit"}</span>
    </div>
  ) : null;

  const apartmentSelect = apartments.length > 1 && (steps || look.template !== "availability") ? (
    <label className="block text-sm font-semibold text-ink">
      Logement
      <select className="input mt-1" value={aptId} onChange={(e) => { setAptId(e.target.value); setFormulaId(""); setSel(NO_DATES); }}>
        {apartments.map((a) => <option key={a.id} value={a.id}>{a.type} — {formatXOF(a.nightlyPrice)}/nuit</option>)}
      </select>
    </label>
  ) : null;

  const formulaPicker = formulas.length ? (
    <div role="radiogroup" aria-label="Formule">
      <p className="mb-2 text-sm font-semibold text-ink">Votre formule</p>
      <div className="grid grid-cols-2 gap-2">
        {[{ id: "", name: "Nuitée", price: apt!.nightlyPrice, mode: "NIGHT" as const, hours: "" }, ...formulas].map((f) => {
          const on = f.id === (formula?.id ?? "");
          return (
            <button key={f.id || "nuit"} type="button" role="radio" aria-checked={on} onClick={() => chooseFormula(f.id)}
              className={"min-w-0 rounded-xl px-3 py-2 text-left " + (on ? "bg-accent-50 ring-2 ring-accent-600" : "bg-white ring-1 ring-slate-300 hover:bg-slate-50")}>
              <span className="block break-words text-sm font-semibold text-ink">{f.name}</span>
              <span className="block text-sm font-bold text-ink">{formatXOF(f.price)}{f.mode === "NIGHT" ? <span className="font-medium text-slate-600"> / nuit</span> : null}</span>
              {f.hours ? <span className="block text-xs text-slate-600">{f.hours}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  // Le calendrier reste monté (sélection conservée) même replié.
  const calendar = (occupied: OccupiedRange[], k: string) => (
    <div className={calendarOpen ? "rounded-xl border border-slate-200 p-3" : "hidden"}>
      <AvailabilityCalendar key={`${k}${dayUse ? "-jour" : ""}`} occupied={occupied} onChange={pickDates} single={dayUse}
        labels={dayUse ? { start: "Choisissez votre date", end: "Choisissez votre date", range: () => `${formula!.name}${formula!.hours ? ` · ${formula!.hours}` : ""}` } : undefined} />
    </div>
  );

  const breakdown = sel.nights > 0 && apt ? (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-slate-700"><span>{nightly.from ? <><s className="text-slate-400">{formatXOF(apt.nightlyPrice)}</s> </> : null}{dayUse ? `${formula!.name}${formula!.hours ? ` (${formula!.hours})` : ""}` : `${formatXOF(nightly.price)} × ${sel.nights} nuit${sel.nights > 1 ? "s" : ""}`}{nightly.from ? ` (tarif dès ${nightly.from} nuits)` : ""}</span><span>{formatXOF(total)}</span></div>
      <div className="flex justify-between text-slate-700"><span>Acompte à la confirmation ({depositPercent} %)</span><span>{formatXOF(deposit)}</span></div>
      <div className="flex justify-between text-slate-700"><span>Reste à régler à l’arrivée</span><span>{formatXOF(total - deposit)}</span></div>
      <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-ink"><span>Total</span><span>{formatXOF(total)}</span></div>
    </div>
  ) : null;

  const unavailable = sel.checkIn && sel.checkOut && !free
    ? <p className="text-sm font-medium text-red-700">Ces dates ne sont pas toutes libres pour ce logement. Choisissez-en d’autres.</p>
    : null;

  const persons = (className = "input") => (
    <input name="personsCount" type="number" min={1} defaultValue={1} className={className} aria-label={guests} />
  );

  const stayFields = (
    <>
      <label className="block text-sm text-muted">Heure d’arrivée prévue (facultatif)
        <input name="expectedArrivalTime" type="time" step={900} className="input mt-1" aria-label="Heure d’arrivée prévue" />
      </label>
      <BeneficiaryFields />
    </>
  );

  const contactFields = (
    <div className="grid gap-3">
      <input ref={contact.name} name="guestName" required placeholder="Votre nom" className="input" aria-label="Votre nom" />
      <input ref={contact.phone} name="guestPhone" required inputMode="tel" placeholder="Téléphone (mobile money)" className="input" aria-label="Téléphone" />
      <input name="guestEmail" type="email" inputMode="email" autoComplete="email" placeholder="E-mail (facultatif, pour la confirmation)" className="input" aria-label="E-mail pour recevoir la confirmation" />
      {steps ? null : stayFields}
    </div>
  );

  const footer = (
    <>
      {state && !state.ok && state.loginRequired ? <LoginToBook message={state.message} /> : null}
      {state && !state.ok && !state.loginRequired ? <p className="text-sm font-medium text-red-600">{state.message}</p> : null}
      <SubmitBtn disabled={!ready} look={look} />
      {look.note ? <p className="text-center text-xs text-slate-600">{look.note}</p> : null}
    </>
  );

  let content: React.ReactNode;
  if (steps) {
    content = (
      <>
        {priceLine}
        <BookingStages flow="steps" color={SAFE_COLOR.test(look.buttonColor) ? look.buttonColor : undefined} total={free && total ? formatXOF(total) : null}
          etapes={[
            { titre: dayUse ? "Votre date" : "Vos dates", manque: free ? null : sel.checkIn && sel.checkOut ? "Ces dates ne sont pas toutes libres pour ce logement." : dayUse ? "Choisissez une date dans le calendrier." : "Choisissez votre arrivée et votre départ dans le calendrier.",
              contenu: <>{apartmentSelect}{formulaPicker}{calendar(occ, aptId)}{unavailable}</> },
            { titre: "Votre séjour", contenu: <><label className="block text-sm font-semibold text-ink">{guests}{persons("input mt-1")}</label>{stayFields}</> },
            { titre: "Vos coordonnées", contenu: contactFields },
          ]}
          envoi={<div className="grid gap-4">{breakdown}{footer}</div>} />
      </>
    );
  } else if (look.template === "availability") {
    content = (
      <>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-display text-lg font-bold text-ink">Disponibilités</p>
            <p className="text-xs text-muted">Acompte de {depositPercent} % à la confirmation</p>
          </div>
          <button type="button" onClick={() => setCalendarOpen((o) => !o)} className="text-sm font-semibold text-brand-800 underline">
            {!sel.checkIn ? (dayUse ? "Choisir la date" : "Choisir les dates") : dayUse ? shortDate(sel.checkIn) : `${shortDate(sel.checkIn)} → ${shortDate(sel.checkOut) ?? "?"}`}
          </button>
        </div>
        {apartments.length === 1 ? formulaPicker : null}
        {calendar(apartments.length === 1 ? occ : [], "all")}
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl ring-1 ring-slate-200">
          {apartments.map((a) => {
            const o = liveOcc[a.id] ?? [];
            const known = !!(sel.checkIn && sel.checkOut);
            const ok = known ? rangeFree(o, sel.checkIn!, sel.checkOut!) : true;
            const chosen = a.id === aptId;
            return (
              <li key={a.id} className={"flex items-center justify-between gap-3 p-3 " + (chosen ? "bg-brand-50" : "bg-white")}>
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{a.type}</p>
                  <p className="text-xs text-slate-600">{chosen && formula ? `${formula.name} : ${formatXOF(formula.price)}${dayUse ? "" : " / nuit"}` : known && !dayUse ? `${formatXOF(nightlyFor(a.nightlyPrice, a.pricingRules, sel.nights).price * sel.nights)} pour ${sel.nights} nuit${sel.nights > 1 ? "s" : ""}` : `${formatXOF(a.nightlyPrice)} / nuit`}</p>
                  {known ? <p className={"text-xs font-semibold " + (ok ? "text-emerald-700" : "text-red-700")}>{ok ? "Libre à ces dates" : "Complet à ces dates"}</p> : null}
                </div>
                <button type="button" disabled={!ok} onClick={() => { if (a.id !== aptId) { setAptId(a.id); if (formula) { setFormulaId(""); if (dayUse) setSel(NO_DATES); } } }}
                  className={"shrink-0 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40 " + (chosen ? "bg-brand-800 text-white" : "bg-white text-ink ring-1 ring-slate-300 hover:bg-slate-50")}>
                  {chosen ? "Choisi" : "Choisir"}
                </button>
              </li>
            );
          })}
        </ul>
        {apartments.length > 1 ? formulaPicker : null}
        {unavailable}
        {breakdown}
        <label className="block text-sm font-semibold text-ink">{guests}{persons("input mt-1")}</label>
        {contactFields}
        {footer}
        <ul className="grid gap-1.5 text-xs text-slate-600">
          {["Paiement par Wave, Orange Money, MTN ou Moov", "Acompte conservé par Moboo jusqu’à l’arrivée", "Code d’arrivée envoyé après le paiement"].map((t) => <li key={t}>✓ {t}</li>)}
        </ul>
      </>
    );
  } else if (look.template === "express") {
    content = <Express apt={apt} occ={occ} sel={sel} setSel={setSel} calendar={calendar} calendarOpen={calendarOpen} setCalendarOpen={setCalendarOpen}
      dayUse={dayUse} head={<>{priceLine}{apartmentSelect}{formulaPicker}</>} tail={<>{unavailable}{sel.nights > 0 && apt ? (
        <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm">
          <div className="flex justify-between gap-3"><span>{dayUse ? `${shortDate(sel.checkIn)} · ${formula!.name}${formula!.hours ? ` (${formula!.hours})` : ""}` : `${shortDate(sel.checkIn)} → ${shortDate(sel.checkOut)} · ${sel.nights} nuit${sel.nights > 1 ? "s" : ""}`}</span><span className="whitespace-nowrap font-bold">{formatXOF(total)}</span></div>
          <div className="flex justify-between gap-3 text-slate-600"><span>À payer après l’accord de l’hôte</span><span className="whitespace-nowrap font-bold text-ink">{formatXOF(deposit)}</span></div>
          <p className="pt-1 text-xs text-slate-600">Wave · Orange Money · MTN MoMo · Moov Money</p>
        </div>
      ) : null}<label className="block text-sm font-semibold text-ink">{guests}{persons("input mt-1")}</label>{contactFields}{footer}</>} />;
  } else {
    content = (
      <>
        {priceLine}
        {apartmentSelect}
        {formulaPicker}
        <div className="overflow-hidden rounded-xl border border-slate-400">
          <button type="button" onClick={() => setCalendarOpen((o) => !o)} className={"grid w-full text-left " + (dayUse ? "" : "grid-cols-2")} aria-expanded={calendarOpen}>
            <span className={"px-3 py-2.5 " + (dayUse ? "" : "border-r border-slate-400")}>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-ink">{dayUse ? "Date" : look.arrivalLabel || DEFAULT_LOOK.arrivalLabel}</span>
              <span className={"block text-sm " + (sel.checkIn ? "text-ink" : "text-slate-500")}>{shortDate(sel.checkIn) ?? "Ajouter une date"}</span>
            </span>
            {dayUse ? null : (
              <span className="px-3 py-2.5">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-ink">{look.departureLabel || DEFAULT_LOOK.departureLabel}</span>
                <span className={"block text-sm " + (sel.checkOut ? "text-ink" : "text-slate-500")}>{shortDate(sel.checkOut) ?? "Ajouter une date"}</span>
              </span>
            )}
          </button>
          <label className="flex items-center justify-between gap-3 border-t border-slate-400 px-3 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-ink">{guests}</span>
            {persons("w-20 rounded-md border border-slate-300 px-2 py-1 text-right text-sm")}
          </label>
        </div>
        {calendar(occ, aptId)}
        {unavailable}
        {contactFields}
        {footer}
        {breakdown}
      </>
    );
  }

  return (
    <form action={action} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <input type="hidden" name="apartmentId" value={aptId} />
      {formula ? <input type="hidden" name="tariffId" value={formula.id} /> : null}
      <input type="hidden" name="checkIn" value={sel.checkIn ?? ""} />
      <input type="hidden" name="checkOut" value={sel.checkOut ?? ""} />
      {content}
    </form>
  );
}

const QUICK_NIGHTS = [1, 2, 3, 7];

/** Modèle C : nombre de nuits en un clic et prochains jours d'arrivée sous les yeux. */
function Express({ dayUse, apt, occ, sel, setSel, calendar, calendarOpen, setCalendarOpen, head, tail }: {
  dayUse: boolean; apt: BookableApt | undefined; occ: OccupiedRange[]; sel: CalendarSelection; setSel: (s: CalendarSelection) => void;
  calendar: (o: OccupiedRange[], k: string) => React.ReactNode; calendarOpen: boolean; setCalendarOpen: (o: boolean) => void;
  head: React.ReactNode; tail: React.ReactNode;
}) {
  const [picked, setNights] = useState(2);
  const nights = dayUse ? 1 : picked;
  const days = useMemo(() => {
    const today = toISO(new Date());
    return Array.from({ length: 14 }, (_, i) => addDays(today, i));
  }, []);
  const choose = (arrival: string, n: number) => setSel({ checkIn: arrival, checkOut: addDays(arrival, n), nights: n });
  return (
    <>
      {head}
      {dayUse ? (
        <button type="button" onClick={() => { setCalendarOpen(!calendarOpen); setSel({ checkIn: null, checkOut: null, nights: 0 }); }} className="self-start text-sm font-semibold text-brand-800 underline">
          {calendarOpen ? "Voir les prochains jours" : "Voir tout le calendrier"}
        </button>
      ) : <div>
        <p className="mb-2 text-sm font-bold text-ink">1. Combien de nuits ?</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_NIGHTS.map((n) => (
            <button key={n} type="button" onClick={() => { setNights(n); setCalendarOpen(false); if (sel.checkIn) choose(sel.checkIn, n); }}
              className={"h-10 rounded-full px-3.5 text-sm font-semibold " + (!calendarOpen && nights === n ? "bg-accent-50 text-accent-700 ring-2 ring-accent-600" : "bg-white text-ink ring-1 ring-slate-300")}>
              {n === 7 ? "1 semaine" : `${n} nuit${n > 1 ? "s" : ""}`}
            </button>
          ))}
          <button type="button" onClick={() => { setCalendarOpen(true); setSel({ checkIn: null, checkOut: null, nights: 0 }); }}
            className={"h-10 rounded-full px-3.5 text-sm font-semibold " + (calendarOpen ? "bg-accent-50 text-accent-700 ring-2 ring-accent-600" : "bg-white text-ink ring-1 ring-slate-300")}>
            Autres dates
          </button>
        </div>
      </div>}
      {calendarOpen ? calendar(occ, `x-${apt?.id}`) : (
        <div className="min-w-0">
          <p className="mb-2 text-sm font-bold text-ink">{dayUse ? "Votre date" : "2. Votre arrivée"}</p>
          <div className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {days.map((d) => {
              const ok = rangeFree(occ, d, addDays(d, nights));
              const inStay = sel.checkIn && sel.checkOut && d >= sel.checkIn && d < sel.checkOut;
              const date = new Date(`${d}T00:00:00`);
              return (
                <button key={d} type="button" disabled={!ok} onClick={() => choose(d, nights)}
                  className={"flex w-14 shrink-0 snap-start flex-col items-center rounded-xl py-2 text-xs disabled:bg-slate-100 disabled:text-slate-400 " +
                    (d === sel.checkIn ? "bg-accent-600 text-white" : inStay ? "bg-accent-100 text-accent-700" : "bg-white text-ink ring-1 ring-slate-300")}>
                  <span>{WEEK[date.getDay()]}</span>
                  <span className="text-base font-bold">{date.getDate()}</span>
                  <span className="text-[10px]">{ok ? MONTH[date.getMonth()] : "pris"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {tail}
    </>
  );
}
