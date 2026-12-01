"use client";

import { useEffect, useRef, useState } from "react";
import { loadAdSlot, trackAdSlot } from "@/app/ad-slot-actions";
import type { SlotAd, SlotId } from "@/lib/ad-slots";

/**
 * Encart publicitaire d'un emplacement (formats standards) : chargé après la page
 * (rotation à chaque visite), vue comptée quand l'encart est réellement à l'écran.
 * Rien n'est affiché s'il n'y a pas de publicité.
 */
export function AdSlot({ slot, zone, type, heading, className = "" }: { slot: Exclude<SlotId, "email_banner">; zone?: string | string[]; type?: string | null; heading?: string; className?: string }) {
  const [ad, setAd] = useState<SlotAd | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const zones = Array.isArray(zone) ? zone.filter(Boolean).join(",") : zone || "";

  useEffect(() => {
    let alive = true;
    loadAdSlot(slot, zones || undefined, type || undefined).then((a) => alive && setAd(a)).catch(() => {});
    return () => { alive = false; };
  }, [slot, zones, type]);

  useEffect(() => {
    if (!ad || !box.current) return;
    const el = box.current;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.5)) {
        io.disconnect();
        void trackAdSlot(ad.id, slot, "view").catch(() => {});
      }
    }, { threshold: [0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [ad, slot]);

  if (!ad?.imageUrl) return null;
  const wide = slot === "home_leaderboard";
  const external = !!ad.ctaUrl && /^https?:/.test(ad.ctaUrl);
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={ad.imageUrl} alt={ad.title ?? "Publicité"} width={wide ? 970 : 300} height={250} loading="lazy"
      className={"block h-auto w-full " + (wide ? "rounded-lg" : "rounded-md")} />
  );
  const media = wide && ad.imageMobileUrl ? (
    <picture>
      <source media="(max-width: 639px)" srcSet={ad.imageMobileUrl} width={320} height={100} />
      {img}
    </picture>
  ) : img;
  return (
    <aside ref={box} aria-label="Publicité" data-ad-slot={slot}
      className={(wide ? "mx-auto w-full max-w-[970px]" : "mx-auto w-full max-w-[300px]") + " " + className}>
      {heading ? <p className="mb-1 font-display text-sm font-bold text-ink">{heading}</p> : null}
      <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted">{ad.badge || "Sponsorisé"}</p>
      {ad.ctaUrl ? (
        <a href={ad.ctaUrl} onClick={() => void trackAdSlot(ad.id, slot, "click").catch(() => {})} className="block transition hover:opacity-95"
          {...(external ? { target: "_blank", rel: "sponsored noopener noreferrer" } : { rel: "sponsored" })}>{media}</a>
      ) : media}
    </aside>
  );
}
