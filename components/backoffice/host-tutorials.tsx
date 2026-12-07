"use client";

import { useState } from "react";
import { HOST_TUTORIALS, hostTutorialMessage, type HostTutorial } from "@/lib/am";

const waNumber = (phone: string) => { const d = phone.replace(/\D/g, ""); return d.length === 10 ? `225${d}` : d; };
const waLink = (t: HostTutorial, phone?: string, name?: string | null) =>
  `https://wa.me/${phone ? waNumber(phone) : ""}?text=${encodeURIComponent(hostTutorialMessage(t, name))}`;

/** Menu « Envoyer un tutoriel » d'un hôte : ouvre WhatsApp sur son numéro, message prêt (vidéo + pas-à-pas). */
export function SendHostTutorial({ phone, name }: { phone: string; name?: string | null }) {
  return (
    <details className="relative">
      <summary className="cursor-pointer list-none rounded-md bg-[#25D366] px-2.5 py-1 text-xs font-bold text-white">Envoyer un tutoriel ▾</summary>
      <ul className="absolute right-0 z-10 mt-1 w-64 space-y-0.5 rounded-md bg-white p-1.5 text-sm shadow-lg ring-1 ring-slate-200">
        {HOST_TUTORIALS.map((t) => (
          <li key={t.key}>
            <a href={waLink(t, phone, name)} target="_blank" rel="noreferrer" title={t.when} className="block rounded px-2 py-1.5 font-medium text-ink hover:bg-slate-100">{t.label}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Les tutoriels des hôtes : les regarder, copier le message, ou l'envoyer à un numéro qui n'est pas dans l'annuaire. */
export function HostTutorialsPanel() {
  const [copied, setCopied] = useState("");
  const copy = async (t: HostTutorial) => {
    const text = hostTutorialMessage(t);
    try { await navigator.clipboard.writeText(text); setCopied(t.key); setTimeout(() => setCopied(""), 2000); } catch { window.prompt("Copiez le message :", text); }
  };
  return (
    <details className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <summary className="cursor-pointer font-display text-base font-bold text-ink">Tutoriels pour les hôtes <span className="text-sm font-normal text-muted">· {HOST_TUTORIALS.length} pas-à-pas avec vidéo, à envoyer par WhatsApp</span></summary>
      <ul className="mt-3 divide-y divide-slate-100">
        {HOST_TUTORIALS.map((t) => (
          <li key={t.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div>
              <p className="font-semibold text-ink">{t.label}</p>
              <p className="text-xs text-muted">{t.when}</p>
            </div>
            <span className="flex flex-wrap gap-2 text-xs font-semibold">
              {t.video ? <a href={t.video} target="_blank" rel="noreferrer" className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">▶ Vidéo</a> : null}
              <a href={t.page} target="_blank" rel="noreferrer" className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">Pas-à-pas</a>
              <button type="button" onClick={() => copy(t)} className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">{copied === t.key ? "Message copié ✓" : "Copier le message"}</button>
              <a href={waLink(t)} target="_blank" rel="noreferrer" className="rounded-md bg-[#25D366] px-2.5 py-1 font-bold text-white">Envoyer par WhatsApp</a>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Pour un hôte de l’annuaire, utilisez le bouton « Envoyer un tutoriel » de sa fiche ci-dessous : WhatsApp s’ouvre directement sur son numéro.</p>
    </details>
  );
}
