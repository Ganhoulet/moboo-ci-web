"use client";

import { useState, useTransition } from "react";
import { saveAppVersionAction, type AppVersion } from "@/app/admin/application/actions";

/** Application → Réglages : version publiée de l'application Moboo.ci (invite et mise à jour obligatoire). */
export function AppVersionForm({ initial }: { initial: AppVersion }) {
  const [v, setV] = useState<AppVersion>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (p: Partial<AppVersion>) => { setV((x) => ({ ...x, ...p })); setMsg(null); };
  const num = (s: string) => Math.max(0, Math.floor(Number(s.replace(/[^0-9]/g, "")) || 0));
  const save = () => start(async () => {
    if (v.minCode > v.latestCode) return setMsg({ ok: false, text: "Le numéro minimal ne peut pas dépasser le dernier numéro publié." });
    const r = await saveAppVersionAction(v);
    setMsg(r.ok ? { ok: true, text: "Version enregistrée : les téléphones la lisent à l’ouverture de l’application." } : { ok: false, text: r.error ?? "Erreur." });
  });
  const field = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none";
  return (
    <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-display text-lg font-bold text-ink">Version de l’application</h2>
      <p className="mt-0.5 max-w-3xl text-sm text-muted">
        L’application compare son numéro à ceux-ci. En dessous du <strong>dernier numéro</strong> : elle propose la mise à jour.
        En dessous du <strong>numéro minimal</strong> : la mise à jour devient obligatoire (0 = jamais obligatoire).
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-semibold text-ink">Dernier numéro publié (code)
          <input className={field + " mt-1"} inputMode="numeric" value={v.latestCode} onChange={(e) => set({ latestCode: num(e.target.value) })} />
        </label>
        <label className="block text-sm font-semibold text-ink">Nom de la version
          <input className={field + " mt-1"} value={v.latestName} maxLength={20} placeholder="1.0.15" onChange={(e) => set({ latestName: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold text-ink">Numéro minimal accepté
          <input className={field + " mt-1"} inputMode="numeric" value={v.minCode} onChange={(e) => set({ minCode: num(e.target.value) })} />
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-3">Nouveautés (affichées dans l’invite de mise à jour)
          <textarea className={field + " mt-1"} rows={3} maxLength={600} value={v.notes} onChange={(e) => set({ notes: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-3">Lien Google Play
          <input className={field + " mt-1"} type="url" value={v.androidUrl} onChange={(e) => set({ androidUrl: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-3">Lien App Store
          <input className={field + " mt-1"} type="url" value={v.iosUrl} placeholder="Quand l’application iPhone sera publiée" onChange={(e) => set({ iosUrl: e.target.value })} />
        </label>
      </div>
      {v.minCode > 0 ? <p className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">Toutes les versions de numéro inférieur à {v.minCode} seront bloquées jusqu’à la mise à jour.</p> : null}
      {msg ? <p className={"mt-3 rounded-md p-3 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}
      <button type="button" disabled={pending} onClick={save} className="mt-4 rounded-md bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-60">{pending ? "Enregistrement…" : "Enregistrer la version"}</button>
    </section>
  );
}
