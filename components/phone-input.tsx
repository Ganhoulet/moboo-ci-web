"use client";

import { useEffect, useState, type InputHTMLAttributes } from "react";
import { getOtpChannelAction } from "@/app/compte/actions";
import type { OtpChannel } from "@/lib/api";
import { DIAL_COUNTRIES, splitPhone } from "@/lib/countries";

const OTHER = "XX";

/** Numéro tel qu'il part au serveur : Côte d'Ivoire tel que tapé, autre pays « +33 6 12… ». */
function emit(iso: string, local: string) {
  if (iso === "CI" || iso === OTHER) return local;
  const c = DIAL_COUNTRIES.find((x) => x.iso === iso);
  // « 06 12 34 56 78 » en France → « +33 6 12 34 56 78 » (le 0 national tombe ; l'Italie le garde).
  const rest = iso === "IT" ? local.trim() : local.trim().replace(/^0(?=\d)/, "");
  return c && rest ? `+${c.dial} ${rest}` : rest;
}

function initial(v: string): { iso: string; local: string } {
  if (!v || !/^\s*(\+|00)/.test(v)) return { iso: "CI", local: v };
  const { country, local } = splitPhone(v);
  if (!country) return { iso: OTHER, local: v };
  if (country.iso === "CI") return { iso: "CI", local };
  return { iso: country.iso, local };
}

/**
 * Champ téléphone : pays au choix devant le numéro, Côte d'Ivoire (+225) par défaut.
 * Un numéro collé avec son indicatif (« +33 6… », « 0033… ») choisit le pays tout seul.
 * `ciOnly` (agents, agences, propriétaires, hôtes) : +225 imposé, sans liste de pays.
 */
export function PhoneInput({ value, defaultValue = "", onValue, ciOnly = false, className = "", name, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> & {
  value?: string; defaultValue?: string; onValue?: (v: string) => void; ciOnly?: boolean;
}) {
  const [st, setSt] = useState(() => initial(value ?? defaultValue));
  const iso = ciOnly ? "CI" : st.iso;
  const out = emit(iso, st.local);
  const country = DIAL_COUNTRIES.find((c) => c.iso === iso);
  const foreignTyped = ciOnly && /^\s*(\+|00)/.test(st.local) && !/^\s*(\+|00)\s*225/.test(st.local);

  const update = (next: { iso: string; local: string }) => {
    // Indicatif tapé ou collé dans le champ : on choisit le pays et on garde le reste.
    if (!ciOnly && /^\s*(\+|00)/.test(next.local)) {
      const { country: c, local } = splitPhone(next.local, next.iso);
      if (c) next = { iso: c.iso, local };
      else next = { iso: OTHER, local: next.local };
    }
    setSt(next);
    onValue?.(emit(ciOnly ? "CI" : next.iso, next.local));
  };

  return (
    <div>
      <div className="flex gap-2">
        {ciOnly ? (
          <span className="input flex w-auto shrink-0 items-center gap-1.5 font-semibold text-ink" aria-label="Côte d’Ivoire, +225">
            <span aria-hidden>🇨🇮</span>+225
          </span>
        ) : (
          <label className="input relative flex w-auto shrink-0 cursor-pointer items-center gap-1.5 pr-7 font-semibold text-ink">
            <span aria-hidden>{country?.flag ?? "🌍"}</span>
            <span>{country ? `+${country.dial}` : "+…"}</span>
            <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-2 h-4 w-4 text-muted" fill="currentColor"><path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <select aria-label="Pays du numéro" value={iso} onChange={(e) => update({ iso: e.target.value, local: st.local.replace(/^\s*(\+|00)\d*\s*/, "") })}
              className="absolute inset-0 cursor-pointer opacity-0">
              {DIAL_COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{c.flag} {c.name} (+{c.dial})</option>)}
              <option value={OTHER}>🌍 Autre pays (taper l’indicatif)</option>
            </select>
          </label>
        )}
        <input {...rest} type="tel" inputMode="tel" autoComplete="tel"
          placeholder={iso === "CI" ? "07 07 12 34 56" : iso === OTHER ? "+44 7700 900123" : iso === "FR" ? "6 12 34 56 78" : "Numéro"}
          value={st.local} onChange={(e) => update({ iso, local: e.target.value })}
          className={"input min-w-0 flex-1 " + className} />
      </div>
      {name ? <input type="hidden" name={name} value={out} /> : null}
      {foreignTyped ? <p className="mt-1 text-xs text-red-600">Les comptes professionnels utilisent un numéro de Côte d’Ivoire (+225), celui du mobile money.</p> : null}
    </div>
  );
}

/** Canal par lequel le code partirait maintenant (« other » tant qu'on ne sait pas). */
export function useOtpChannel(): OtpChannel {
  const [c, setC] = useState<OtpChannel>("other");
  useEffect(() => {
    let alive = true;
    getOtpChannelAction().then((x) => { if (alive) setC(x); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return c;
}
export const otpButtonLabel = (c: OtpChannel) => (c === "whatsapp" ? "Recevoir le code par WhatsApp" : c === "sms" ? "Recevoir le code par SMS" : "Recevoir mon code");
