"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Texte « À propos » d'un pro : quatre lignes, puis « Voir plus » s'il dépasse.
 * Le texte entier reste dans la page (repli visuel seulement) : Google le lit en totalité.
 */
export function AboutText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 2);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, open]);
  return (
    <div className={className}>
      <p ref={ref} className={"max-w-3xl whitespace-pre-line break-words leading-relaxed text-slate-700" + (open ? "" : " line-clamp-4")}>{text}</p>
      {long ? (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 py-1 text-sm font-semibold text-brand-800 underline-offset-2 hover:underline">
          {open ? "Voir moins" : "Voir plus"}
        </button>
      ) : null}
    </div>
  );
}
