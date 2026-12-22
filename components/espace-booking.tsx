"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitEventReservation, type ReserveState } from "@/app/reserver/actions";
import { AccountToBook, BookingDone } from "@/components/booking-account";
import { useBookingContact } from "./use-booking-contact";
import { useLiveOccupied } from "./use-live-occupied";
import { AvailabilityCalendar, type CalendarSelection } from "./availability-calendar";
import { API_URL, formatXOF, type EspaceConditions, type OccupiedRange } from "@/lib/api";
import { BookingStages, type BookingFlow } from "@/components/booking-stages";
import { champsOuDefaut, type ChampsReservation } from "@/lib/champs-reservation";
import { devisQuery, regleAnnulation, toutEnLigne, payableALArrivee } from "@/lib/espace-durees";

type CreneauKey = "matinee" | "apres_midi" | "soiree" | "journee";
type DureeKey = CreneauKey | "heure" | "mois";
interface OptionPayante { id: string; nom: string; prix: number; unite: "forfait" | "par_invite"; description: string | null }
interface Slots {
  creneaux: { key: CreneauKey; label: string; debut: string; fin: string }[]; days: Record<string, { pris: CreneauKey[]; full: boolean }>; options?: OptionPayante[];
  /** Horaires propres à certains jours de la semaine (« 0 » = dimanche) : salle fermée ou heures différentes. */
  parJour?: Record<string, { ferme: boolean; creneaux: { key: CreneauKey; debut: string; fin: string }[] }>;
  /** Lieu de travail : prix à l'heure et au mois, nombre de postes quand l'espace se loue par place. */
  heure?: { prix: number; min: number; max: number } | null;
  mois?: { prix: number; max: number } | null;
  postes?: number | null;
}
interface Debut { debut: string; fin: string; libre: boolean }
interface Devis { total: number; lignes: { label: string; montant: number }[]; disponible: boolean; restants?: number | null; start: string; end: string }
const jourFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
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
  fromUnit,
  courte,
  mois,
  depositPercent = 30,
  mode = "MOBOO",
  canChooseMoboo = false,
  soldeDaysBefore = 7,
  travail = false,
  capaciteMax,
  champs: champsRecus,
  flow = "page",
  main,
}: {
  espaceId: string;
  occupied: OccupiedRange[];
  fromPrice?: number | null;
  /** « / heure », « / mois » : seulement quand le prix « dès » n'est pas une journée. */
  fromUnit?: string;
  courte: EspaceConditions["courte"];
  mois: EspaceConditions["mois"];
  depositPercent?: number;
  mode?: "DIRECT" | "MOBOO";
  canChooseMoboo?: boolean;
  soldeDaysBefore?: number;
  /** Lieu de travail : motifs et mots adaptés. */
  travail?: boolean;
  capaciteMax?: number | null;
  /** Motifs et mots adaptés au type d'espace (donnés par le moteur). */
  champs?: ChampsReservation | null;
  /** Tout sur une page, ou étape par étape (back-office → Formulaire de réservation). */
  flow?: BookingFlow;
  /** Petites réservations : paiement au propriétaire à l'arrivée, s'il l'accepte. */
  main?: EspaceConditions["main"];
}) {
  const champs = champsOuDefaut(champsRecus, travail);
  // Mode « reste au propriétaire » : le client peut préférer tout payer par Moboo (si la salle le permet).
  const [paiement, setPaiement] = useState<"direct" | "moboo">("direct");
  const [sel, setSel] = useState<CalendarSelection>({ checkIn: null, checkOut: null, nights: 0 });
  // Calendrier en direct : réservations Moboo Event, site et application.
  const liveOcc = useLiveOccupied("esp", { [espaceId]: occupied })[espaceId] ?? occupied;
  const [state, action] = useFormState<ReserveState, FormData>(submitEventReservation, null);
  const contact = useBookingContact();

  // Lot 2 : réservation par créneau (matinée, après-midi, soirée, journée) avec prix calculé.
  const [slots, setSlots] = useState<Slots | null>(null);
  const [options, setOptions] = useState<string[]>([]); // lot 3 : options payantes cochées
  const [creneau, setCreneau] = useState<DureeKey | null>(null);
  const [nbHeures, setNbHeures] = useState(1);
  const [nbMois, setNbMois] = useState(1);
  const [debut, setDebut] = useState<string | null>(null);
  const [debuts, setDebuts] = useState<Debut[] | null>(null);
  const [invites, setInvites] = useState(Math.min(champs.nombre, capaciteMax || champs.nombre));
  const [devis, setDevis] = useState<Devis | null>(null);
  const [devisErr, setDevisErr] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${API_URL}/marketplace/espaces/${encodeURIComponent(espaceId)}/creneaux`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)).then((d) => {
        setSlots(d && Array.isArray(d.creneaux) ? d : null);
        if (d?.heure) setNbHeures((n) => Math.max(n, d.heure.min));
      }).catch(() => setSlots(null));
  }, [espaceId, JSON.stringify(liveOcc)]); // eslint-disable-line react-hooks/exhaustive-deps
  const parCreneau = !!(slots?.creneaux.length || slots?.heure || slots?.mois);
  const postes = slots?.postes ?? null;
  const maxPersonnes = Math.min(postes ?? Infinity, capaciteMax || Infinity);
  const nbOk = invites >= 1 && invites <= maxPersonnes;
  // À l'heure et au poste : tout est payé en ligne, sans choix ni reste.
  const tout = toutEnLigne(creneau, postes);
  const day = sel.checkIn;
  const nbJours = creneau === "journee" && sel.checkOut ? Math.max(1, sel.nights) : 1;
  const arriveePossible = payableALArrivee(main, creneau, postes, nbJours, devis?.total);
  const arrivee = arriveePossible && paiement === "direct";
  const direct = !tout && !arrivee && mode === "DIRECT" && paiement === "direct";
  const prisCeJour = (day && slots?.days[day]?.pris) || [];
  const choix: { key: DureeKey; label: string; note: string }[] = slots ? [
    ...(slots.heure ? [{ key: "heure" as const, label: "À l’heure", note: `${formatXOF(slots.heure.prix)} l’heure${slots.heure.min > 1 ? ` · ${slots.heure.min} h au moins` : ""}` }] : []),
    ...slots.creneaux.map((c) => ({ key: c.key as DureeKey, label: c.label, note: "" })),
    ...(slots.mois ? [{ key: "mois" as const, label: "Au mois", note: `${formatXOF(slots.mois.prix)} par mois` }] : []),
  ] : [];
  const jourParticulier = day ? slots?.parJour?.[String(new Date(`${day}T00:00:00Z`).getUTCDay())] : undefined;
  const heuresDuJour = (c: { key: CreneauKey; debut: string; fin: string }) => jourParticulier?.creneaux.find((x) => x.key === c.key) ?? c;
  const fullDays = useMemo<OccupiedRange[]>(
    () => Object.entries(slots?.days ?? {}).filter(([, v]) => v.full).map(([d]) => ({ from: d, to: nextDay(d) })),
    [slots],
  );
  useEffect(() => { if (creneau && (prisCeJour as string[]).includes(creneau)) setCreneau(null); }, [day, slots]); // eslint-disable-line react-hooks/exhaustive-deps
  // À l'heure : débuts possibles ce jour-là, pour la durée et le nombre de postes choisis.
  useEffect(() => {
    setDebuts(null);
    if (creneau !== "heure" || !day) { setDebut(null); return; }
    let actif = true;
    const q = new URLSearchParams({ date: day, heures: String(nbHeures), invites: String(invites || 1) });
    fetch(`${API_URL}/marketplace/espaces/${encodeURIComponent(espaceId)}/heures?${q}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { debuts: [] })).catch(() => ({ debuts: [] }))
      .then((d: { debuts: Debut[] }) => {
        if (!actif) return;
        setDebuts(d.debuts);
        setDebut((cur) => (d.debuts.some((x) => x.debut === cur && x.libre) ? cur : null));
      });
    return () => { actif = false; };
  }, [creneau, day, nbHeures, invites, espaceId, slots]);
  useEffect(() => {
    setDevis(null); setDevisErr(null);
    if (!parCreneau || !day || !creneau || (creneau === "heure" && !debut)) return;
    let actif = true;
    const t = setTimeout(() => {
      const q = devisQuery({ date: day, creneau, jours: nbJours, personnes: invites, debut, heures: nbHeures, mois: nbMois, options });
      fetch(`${API_URL}/marketplace/espaces/${encodeURIComponent(espaceId)}/devis?${q}`, { cache: "no-store" })
        .then(async (r) => { const d = await r.json().catch(() => null); if (!actif) return; if (r.ok) setDevis(d); else setDevisErr(d?.error?.message || d?.message || "Prix indisponible."); })
        .catch(() => { if (actif) setDevisErr("Prix indisponible."); });
    }, 300);
    return () => { actif = false; clearTimeout(t); };
  }, [parCreneau, day, creneau, nbJours, invites, espaceId, options, debut, nbHeures, nbMois]);
  const annulation = regleAnnulation(creneau, postes, courte, mois);

  const ready = parCreneau ? !!(day && creneau && devis?.disponible && nbOk) : !!(sel.checkIn && sel.checkOut);

  const personnes = (
        <label className="text-sm font-semibold text-ink">
        {postes ? `Nombre de postes (une place par personne, ${postes} au total)` : champs.personnes === "personnes" ? "Nombre de personnes" : "Nombre d’invités"}
        <input name="nbInvites" type="number" min={1} max={Number.isFinite(maxPersonnes) ? maxPersonnes : undefined} value={invites} onChange={(e) => setInvites(Number(e.target.value) || 0)} className="input mt-1" />
        </label>
  );
  const nbManque = nbOk ? null : Number.isFinite(maxPersonnes) ? `Indiquez un nombre entre 1 et ${maxPersonnes}.` : "Indiquez le nombre de personnes.";
  const etapes = [
    {
      titre: travail || champs.personnes === "personnes" ? "Quelle date ?" : "La date de l’événement",
      manque: day && (parCreneau || sel.checkOut) ? null : parCreneau ? "Choisissez une date dans le calendrier." : "Choisissez la date de début et la date de fin.",
      contenu: (<div className="rounded-xl border border-slate-200 p-3">
        <AvailabilityCalendar occupied={parCreneau ? fullDays : liveOcc} onChange={setSel}
          labels={parCreneau ? { start: travail ? "Choisissez la date" : "Choisissez la date de l’événement", end: !slots?.creneaux.some((c) => c.key === "journee") ? "Date choisie" : "Date choisie · pour une journée sur plusieurs jours, touchez aussi le dernier jour", range: (n) => `Du premier au dernier jour : ${n} jour${n > 1 ? "s" : ""}` } : undefined} />
      </div>),
    },
    ...(parCreneau ? [{
      titre: slots?.heure || slots?.mois ? "Pour combien de temps ?" : "Quel créneau ?",
      manque: (postes ? nbManque : null) ?? (!creneau ? "Choisissez une durée." : creneau === "heure" && !debut ? "Choisissez l’heure de début." : devisErr ? devisErr : !devis ? "Calcul du prix en cours…" : devis.disponible ? null : "Déjà réservé à ce moment-là : changez de date ou de durée."),
      contenu: (<>
        {postes ? personnes : null}
      {parCreneau ? (
        <div>
          <p className="text-sm font-semibold text-ink">{day ? (slots?.heure || slots?.mois ? "Choisissez la durée" : "Choisissez le créneau") : "Choisissez d’abord une date"}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {choix.map((c) => {
              const horaire = slots!.creneaux.find((x) => x.key === c.key);
              const pris = (prisCeJour as string[]).includes(c.key);
              const on = creneau === c.key;
              return (
                <button key={c.key} type="button" disabled={!day || pris} onClick={() => setCreneau(c.key)}
                  className={"rounded-xl px-3 py-2 text-left text-sm ring-1 disabled:opacity-40 " + (on ? "bg-accent-600 text-white ring-accent-600" : "bg-white text-ink ring-slate-300 hover:bg-slate-50")}>
                  <span className="block font-semibold">{c.label}</span>
                  <span className={"block text-xs " + (on ? "text-white/90" : "text-muted")}>{!horaire ? c.note : jourParticulier?.ferme ? "Fermé ce jour-là" : pris ? "Déjà réservé" : `${heuresDuJour(horaire).debut} – ${heuresDuJour(horaire).fin}`}</span>
                </button>
              );
            })}
          </div>
          {creneau === "journee" ? <p className="mt-1 text-xs text-muted">Plusieurs jours ? Choisissez aussi la date de fin dans le calendrier.</p> : null}
          {creneau === "heure" && slots?.heure ? (
            <div className="mt-3 grid gap-3">
              <label className="text-sm font-semibold text-ink">
                Combien d’heures ?
                <select className="input mt-1" value={nbHeures} onChange={(e) => setNbHeures(Number(e.target.value))}>
                  {Array.from({ length: slots.heure.max - slots.heure.min + 1 }, (_, i) => slots.heure!.min + i).map((n) => <option key={n} value={n}>{n} heure{n > 1 ? "s" : ""}</option>)}
                </select>
              </label>
              <div>
                <p className="text-sm font-semibold text-ink">Heure de début</p>
                {debuts === null ? <p className="mt-1 text-xs text-muted">Recherche des horaires libres…</p>
                  : !debuts.some((d) => d.libre) ? <p className="mt-1 text-sm font-medium text-red-600">Aucun horaire libre ce jour-là pour cette durée : changez de date ou de durée.</p>
                  : (
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {debuts.map((d) => (
                        <button key={d.debut} type="button" disabled={!d.libre} onClick={() => setDebut(d.debut)} aria-pressed={debut === d.debut}
                          aria-label={d.libre ? `De ${d.debut} à ${d.fin}` : `${d.debut} : indisponible`}
                          className={"rounded-lg px-1 py-2 text-sm font-semibold ring-1 disabled:line-through disabled:opacity-40 " + (debut === d.debut ? "bg-accent-600 text-white ring-accent-600" : "bg-white text-ink ring-slate-300 hover:bg-slate-50")}>
                          {d.debut}
                        </button>
                      ))}
                    </div>
                  )}
                <p className="mt-1 text-xs text-muted">Réservez au moins 3 heures à l’avance.</p>
              </div>
            </div>
          ) : null}
          {creneau === "mois" && slots?.mois ? (
            <label className="mt-3 block text-sm font-semibold text-ink">
              Combien de mois ?
              <select className="input mt-1" value={nbMois} onChange={(e) => setNbMois(Number(e.target.value))}>
                {Array.from({ length: slots.mois.max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} mois</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-muted">À partir de la date choisie. Pour rester plus longtemps, envoyez une nouvelle demande.</span>
            </label>
          ) : null}
        </div>
      ) : null}

      </>),
    }] : []),
    {
      titre: "Votre demande",
      manque: postes ? null : nbManque,
      contenu: (<div className="grid gap-3">
        <label className="text-sm font-semibold text-ink">
          {champs.question}
          <select name="typeEvenement" defaultValue={champs.motifs[0]} className="input mt-1">
            {champs.motifs.map((e) => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
          </select>
        </label>
        <input name="nomEvenement" maxLength={120} placeholder={champs.precision} aria-label={champs.precision} className="input" />
        {postes ? null : personnes}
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
      </div>),
    },
    {
      titre: "Vos coordonnées",
      contenu: (<div className="grid gap-3">
        <input ref={contact.name} name="guestName" required placeholder="Votre nom" className="input" />
        <input ref={contact.phone} name="guestPhone" required inputMode="tel" placeholder="Téléphone" className="input" />
        <input name="guestEmail" type="email" inputMode="email" autoComplete="email" placeholder="E-mail (facultatif, pour la confirmation)" className="input" aria-label="E-mail pour recevoir la confirmation" />
      </div>),
    },
  ];
  const envoi = (<div>
      {devis ? (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
          {creneau === "heure" ? <p className="mb-2 font-semibold text-ink">{jourFr(devis.start)}, de {devis.start.slice(11, 16)} à {devis.end.slice(11, 16)}</p> : null}
          {creneau === "mois" ? <p className="mb-2 font-semibold text-ink">Du {jourFr(devis.start)} au {jourFr(devis.end)}</p> : null}
          {devis.lignes.map((l) => (
            <div key={l.label} className="flex justify-between gap-3"><span className="text-slate-600">{l.label}</span><span className="whitespace-nowrap font-semibold text-ink">{formatXOF(l.montant)}</span></div>
          ))}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base"><span className="font-bold text-ink">Total</span><span className="font-extrabold text-ink">{formatXOF(devis.total)}</span></div>
          {!devis.disponible ? <p className="mt-1 font-semibold text-red-600">{devis.restants ? `Il ne reste que ${devis.restants} poste${devis.restants > 1 ? "s" : ""} à ce moment-là : réduisez le nombre ou changez d’horaire.` : "Déjà réservé à ce moment-là : changez de date ou de durée."}</p> : null}
        </div>
      ) : devisErr ? <p className="mt-3 text-sm font-medium text-red-600">{devisErr}</p> : null}

      {state && !state.ok && state.loginRequired ? <AccountToBook /> : null}
      {state && !state.ok && !state.loginRequired ? <p className="mt-2 text-sm font-medium text-red-600">{state.message}</p> : null}

      {arriveePossible ? (
        <fieldset className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
          <legend className="px-1 font-semibold text-ink">Comment payer ?</legend>
          <label className="flex items-start gap-2">
            <input type="radio" name="paiement" value="direct" className="mt-1" checked={paiement === "direct"} onChange={() => setPaiement("direct")} />
            <span><span className="font-semibold text-ink">À votre arrivée</span>, directement au propriétaire</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="radio" name="paiement" value="moboo" className="mt-1" checked={paiement === "moboo"} onChange={() => setPaiement("moboo")} />
            <span><span className="font-semibold text-ink">En ligne</span>, par mobile money, une fois la demande acceptée</span>
          </label>
        </fieldset>
      ) : mode === "DIRECT" && canChooseMoboo && !tout ? (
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
        {arrivee
          ? "Si le propriétaire accepte, votre réservation est confirmée tout de suite : vous recevez l’adresse et un code à lui donner en arrivant. S’il préfère un paiement en ligne, vous recevez un lien Moboo. Sinon, ne payez rien avant d’être sur place."
          : tout
          ? `Le propriétaire confirme, puis vous payez la totalité en ligne${creneau === "heure" ? ` dans les ${courte.payHours} heures` : ""} ; l’argent est gardé par Moboo et versé au propriétaire après votre venue. Aucun débit avant confirmation.`
          : direct
          ? `Le propriétaire confirme la date et le prix. Vous payez ensuite ${depositPercent} % en ligne pour bloquer la date, gardés par Moboo. Après la visite : salle non conforme à l’annonce = acompte remboursé à 100 % ; sinon vous payez le reste directement au propriétaire. Aucun débit avant confirmation.`
          : `Le propriétaire confirme la date et le prix. Vous payez ensuite ${depositPercent} % en ligne pour bloquer la date, le solde quelques jours avant ; l’argent est gardé par Moboo jusqu’après l’événement. Aucun débit avant confirmation.`}
      </p>
      {arrivee ? <p className="mt-2 text-xs text-muted"><span className="font-semibold text-ink">Annulation :</span> gratuite jusqu’à l’heure de début si vous payez à l’arrivée.</p> : annulation ? <p className="mt-2 text-xs text-muted"><span className="font-semibold text-ink">Annulation :</span> {annulation}.</p> : null}
  </div>);

  if (state?.ok) return <BookingDone message={state.message} account={state.account} />;

  return (
    <form action={action} className="grid min-w-0 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <input type="hidden" name="espaceId" value={espaceId} />
      <input type="hidden" name="dateDebut" value={sel.checkIn ?? ""} />
      <input type="hidden" name="dateFin" value={parCreneau ? sel.checkIn ?? "" : sel.checkOut ?? ""} />
      {parCreneau ? <input type="hidden" name="creneau" value={creneau ?? ""} /> : null}
      {parCreneau ? <input type="hidden" name="nbJours" value={nbJours} /> : null}
      {creneau === "heure" ? <><input type="hidden" name="heureDebut" value={debut ?? ""} /><input type="hidden" name="nbHeures" value={nbHeures} /></> : null}
      {creneau === "mois" ? <input type="hidden" name="nbMois" value={nbMois} /> : null}
      {postes ? <input type="hidden" name="postes" value="1" /> : null}
      {parCreneau ? options.map((o) => <input key={o} type="hidden" name="options" value={o} />) : null}

      {fromPrice ? (
        <div className="mb-3 flex items-baseline gap-1">
          <span className="text-sm text-muted">À partir de</span>
          <span className="text-2xl font-extrabold text-ink">{formatXOF(fromPrice)}</span>
          {fromUnit || postes ? <span className="text-sm text-muted">{[fromUnit, postes ? "par poste" : ""].filter(Boolean).join(" ")}</span> : null}
        </div>
      ) : null}

      <BookingStages flow={flow} etapes={etapes} total={devis?.disponible ? formatXOF(devis.total) : null} envoi={envoi} />
    </form>
  );
}
