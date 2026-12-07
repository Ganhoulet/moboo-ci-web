"use client";

import { useState } from "react";

/** Lien public d'un bien : le copier, ou l'envoyer au client par WhatsApp avec un message prêt. */
export function HostLinkActions({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Bonjour, voici le lien pour réserver « ${name} » sur Moboo.ci : ${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copiez le lien :", url); }
  };
  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" onClick={copy} className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">{copied ? "Lien copié ✓" : "Copier le lien"}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="rounded-md bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-800">Envoyer au client</a>
    </span>
  );
}
