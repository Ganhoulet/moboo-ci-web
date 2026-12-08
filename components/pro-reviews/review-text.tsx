"use client";

import { useState } from "react";

/** Commentaire d'un avis : les longs textes sont repliés, avec « Voir plus / Voir moins ». */
export function ReviewText({ text, max = 260 }: { text: string; max?: number }) {
  const [open, setOpen] = useState(false);
  if (text.length <= max + 40) return <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{text}</p>;
  const cut = text.slice(0, max).replace(/\s+\S*$/, "");
  return (
    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
      {open ? text : `${cut}… `}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="ml-1 font-semibold text-brand-800 underline-offset-2 hover:underline">{open ? "Voir moins" : "Voir plus"}</button>
    </p>
  );
}
