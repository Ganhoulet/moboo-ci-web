"use client";

import { useEffect, useState, type InputHTMLAttributes } from "react";
import { getOtpChannelAction } from "@/app/compte/actions";
import type { OtpChannel } from "@/lib/api";

/** Numéro saisi avec son propre indicatif (+33…, 0033…, 225…) : on n'affiche pas « +225 » devant. */
const hasDialCode = (v: string) => /^\s*(\+|00|225\s*\d)/.test(v);

/**
 * Champ téléphone : indicatif de la Côte d'Ivoire (+225) déjà en place, il suffit de taper
 * les 10 chiffres. Un autre pays reste possible en commençant par « + ».
 */
export function PhoneInput({ value, defaultValue = "", onValue, className = "", ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> & {
  value?: string; defaultValue?: string; onValue?: (v: string) => void;
}) {
  const [own, setOwn] = useState(defaultValue);
  const v = value ?? own;
  const prefix = !hasDialCode(v);
  return (
    <div className="relative">
      {prefix ? (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-1.5 border-r border-slate-200 px-3 text-sm font-semibold text-ink">
          <span>🇨🇮</span>+225
        </span>
      ) : null}
      <input {...rest} type="tel" inputMode="tel" autoComplete="tel" placeholder="07 07 12 34 56" value={v}
        onChange={(e) => { setOwn(e.target.value); onValue?.(e.target.value); }}
        style={prefix ? { paddingLeft: "6.25rem" } : undefined} className={"input " + className} />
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
