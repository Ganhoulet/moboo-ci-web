"use client";

import { useMemo, useState } from "react";
import type { WaTemplateItem, WaUseView } from "@/app/admin/centre-marketing/canaux/actions";

const CATEGORY = { AUTHENTICATION: "Authentification", UTILITY: "Utilité", MARKETING: "Marketing" } as const;
type State = "ok" | "wait" | "refused" | "missing" | "unset" | "unknown";
const BADGE: Record<State, [string, string]> = {
  ok: ["Modèle approuvé", "bg-emerald-100 text-emerald-700"],
  wait: ["En attente de Meta", "bg-amber-100 text-amber-800"],
  refused: ["Refusé par Meta", "bg-red-100 text-red-700"],
  missing: ["Modèle à créer", "bg-amber-100 text-amber-800"],
  unset: ["Modèle à choisir", "bg-amber-100 text-amber-800"],
  unknown: ["Modèle non vérifié", "bg-slate-100 text-slate-600"],
};

/** « Ce qui utilise WhatsApp » : un interrupteur par usage, avec l'état de son modèle chez Meta. */
export function WhatsappUses({ uses, values, onToggle, meta, pending, onTemplate }: {
  uses: WaUseView[]; values: Record<string, boolean>; onToggle: (key: string, on: boolean) => void;
  /** Modèles du compte Meta ; null : pas encore lus. */
  meta: WaTemplateItem[] | null; pending: boolean;
  onTemplate: (use: string, index: number, name: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const groups = useMemo(() => [...new Set(uses.map((u) => u.group))], [uses]);
  const stateOf = (name: string): State => {
    if (!name) return "unset";
    if (!meta) return "unknown";
    const t = meta.filter((x) => x.name === name);
    if (!t.length) return "missing";
    return t.some((x) => x.status === "APPROVED") ? "ok" : t.every((x) => x.status === "REJECTED") ? "refused" : "wait";
  };
  const copy = (id: string, text: string) => { void navigator.clipboard?.writeText(text); setCopied(id); };
  const Copy = ({ id, text, label }: { id: string; text: string; label: string }) => (
    <button type="button" onClick={() => copy(id, text)} className="rounded bg-white px-2 py-1 text-xs font-semibold text-brand-800 ring-1 ring-slate-200 hover:bg-slate-50">{copied === id ? "Copié" : label}</button>
  );

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g}>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g}</h4>
          <ul className="mt-2 divide-y divide-slate-100 rounded-md ring-1 ring-slate-200">
            {uses.filter((u) => u.group === g).map((u) => {
              const on = values[u.key] === true;
              const states = u.templates.map((t) => stateOf(t.name));
              const worst = (["refused", "unset", "missing", "wait", "unknown", "ok"] as State[]).find((s) => states.includes(s));
              return (
                <li key={u.key} className="p-3">
                  <div className="flex items-start gap-3">
                    <button type="button" role="switch" aria-checked={on} aria-label={u.label} onClick={() => onToggle(u.key, !on)}
                      className={"relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition " + (on ? "bg-emerald-600" : "bg-slate-300")}>
                      <span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (on ? "left-[22px]" : "left-0.5")} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{u.label}</p>
                      <p className="text-xs text-muted">{u.help}</p>
                      {u.freeText ? <p className="mt-1 text-xs text-amber-800">Message libre : n’arrive que si la personne a écrit à Moboo sur WhatsApp dans les 24 h. À laisser éteint en général.</p> : null}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {worst ? <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + BADGE[worst][1]}>{BADGE[worst][0]}</span> : null}
                      {u.templates.length ? (
                        <button type="button" aria-expanded={open === u.key} onClick={() => setOpen(open === u.key ? null : u.key)} className="text-xs font-semibold text-brand-800 hover:underline">
                          {open === u.key ? "Fermer" : u.templates.length > 1 ? `${u.templates.length} modèles` : "Voir le modèle"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {on && worst && worst !== "ok" && worst !== "unknown" ? (
                    <p className="mt-2 text-xs text-amber-800 sm:ml-14">Allumé, mais rien ne partira par WhatsApp tant que le modèle n’est pas approuvé : le secours habituel prend le relais.</p>
                  ) : null}
                  {open === u.key ? (
                    <div className="mt-3 space-y-3 sm:ml-14">
                      {u.templates.map((t, i) => {
                        const id = `${u.key}:${i}`;
                        const create = t.name || t.suggested;
                        const st = stateOf(t.name);
                        const value = names[id] ?? (t.name || t.suggested);
                        return (
                          <div key={id} className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
                            <div className="flex flex-wrap items-center gap-2">
                              {t.label ? <span className="text-xs font-semibold text-slate-600">{t.label}</span> : null}
                              <code className="text-sm font-bold text-brand-800">{create}</code>
                              <span className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + BADGE[st][1]}>{BADGE[st][0]}</span>
                              <span className="flex-1" />
                              <Copy id={id + "n"} text={create} label="Copier le nom" />
                              {t.category !== "AUTHENTICATION" ? <Copy id={id + "t"} text={t.body} label="Copier le texte" /> : null}
                            </div>
                            <p className="text-xs text-slate-600">Catégorie chez Meta : <strong>{CATEGORY[t.category]}</strong>, langue French.</p>
                            <p className="whitespace-pre-line text-xs text-slate-700">{t.body}</p>
                            {t.examples?.length ? <p className="text-[11px] text-muted">Exemples à donner à Meta : {t.examples.map((e, n) => `{{${n + 1}}} = ${e}`).join(" · ")}</p> : null}
                            {t.editable ? (
                              <div className="flex flex-wrap items-end gap-2">
                                <label className="min-w-[220px] flex-1 text-xs font-semibold text-slate-500">Nom du modèle utilisé par Moboo
                                  <input value={value} onChange={(e) => setNames((n) => ({ ...n, [id]: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm font-normal text-ink focus:border-brand-600 focus:outline-none" />
                                </label>
                                <button type="button" disabled={pending || value.trim() === t.name} onClick={() => onTemplate(u.key, i, value.trim())} className="rounded-md bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-40">Utiliser ce modèle</button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
