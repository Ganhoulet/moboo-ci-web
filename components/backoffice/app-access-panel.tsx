"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AccessChannel, AccessSent } from "@/app/admin/backoffice-actions";
import { openAppAction, type AppKey, type UserApps } from "@/app/admin/utilisateurs/fiche-actions";
import { AccessResult, ChannelSelect } from "./resi-access-panel";
import { ago } from "./ui";

const APPS: [AppKey, string][] = [["event", "Moboo Event"], ["pro", "Moboo Pro"]];

/** Accès à Moboo Event et Moboo Pro : état, et lien pour que le client choisisse son mot de passe. */
export function AppAccessPanel({ id, apps, emailFake, canManage }: { id: string; apps: UserApps; emailFake: boolean; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [channel, setChannel] = useState<AccessChannel>("whatsapp");
  const [res, setRes] = useState<{ app: AppKey; access?: AccessSent; error?: string } | null>(null);
  const open = (app: AppKey, name: string) => {
    if (!window.confirm(`Préparer l’accès à ${name} ? Le client recevra un lien pour choisir son mot de passe. Ce mot de passe remplacera celui de Moboo.ci.`)) return;
    start(async () => {
      const r = await openAppAction(id, app, channel).catch(() => null);
      setRes(r?.ok ? { app, access: r.data } : { app, error: r?.error ?? "Pas de réponse du serveur : rechargez la page." });
      if (r?.ok) router.refresh();
    });
  };
  return (
    <div className="space-y-3 text-sm">
      {canManage ? <label className="block text-xs text-muted">Envoyer le lien par <ChannelSelect value={channel} onChange={setChannel} emailFake={emailFake} /></label> : null}
      {APPS.map(([app, name]) => {
        const s = apps[app];
        return (
          <div key={app} className="space-y-1.5 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
            <p className="flex items-center justify-between gap-2"><strong className="text-ink">{name}</strong><span className={s.ready ? "text-emerald-700" : "text-muted"}>{s.ready ? "✓ Peut se connecter" : "Pas encore d’accès"}</span></p>
            {s.login ? <p className="break-all text-xs text-muted">Identifiant : {s.login}</p> : null}
            {s.espaces ? <p className="text-xs text-muted">{s.espaces} espace(s) enregistré(s)</p> : null}
            {s.lastSeenAt ? <p className="text-xs text-muted">Vu {ago(s.lastSeenAt)}</p> : null}
            {s.blocked ? <p className="text-xs text-amber-800">{s.blocked}</p> : null}
            {canManage && !s.blocked ? (
              <button type="button" disabled={pending} onClick={() => open(app, name)} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                {pending ? "En cours…" : s.ready ? "Renvoyer un lien d’accès" : `Ouvrir ${name}`}
              </button>
            ) : null}
            {res?.app === app ? res.error ? <p role="alert" className="text-red-600">{res.error}</p> : res.access ? <AccessResult r={res.access} /> : null : null}
          </div>
        );
      })}
    </div>
  );
}
