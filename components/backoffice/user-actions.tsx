"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  banUserAction, logoutUserAction, reactivateUserAction, resetUser2faAction, setUserVerifiedAction, suspendUserAction, updateUserAction, uploadAvatarAction,
} from "@/app/admin/backoffice-actions";
import { accountTypeDef } from "@/lib/accounts";
import { TYPE_LABEL } from "./ui";

type Msg = { ok: boolean; text: string } | null;
interface Account {
  id: string; name: string; phone: string; accountStatus: string; verified: boolean; twoFactor: boolean; isAdmin: boolean; fixedAdmin: boolean;
  firstName: string | null; lastName: string | null; email: string | null; username: string | null; companyName: string | null;
  city: string | null; commune: string | null; whatsapp: string | null; accountType: string;
  accountSubtype?: string | null; accountRole?: string | null; avatarUrl?: string | null; emailIssue?: string | null;
  facebook?: string | null; instagram?: string | null; tiktok?: string | null; linkedin?: string | null;
  bio?: string | null; serviceAreas?: string[] | null;
}

const DURATIONS = [
  { days: 1, label: "24 heures" }, { days: 3, label: "3 jours" }, { days: 7, label: "7 jours" },
  { days: 30, label: "30 jours" }, { days: 0, label: "Sans date de fin" },
];

/** Panneau d'actions de la fiche utilisateur (suspendre, bannir, réactiver, déconnecter…). */
export function UserActions({ a, canManage, canEdit = canManage, canHelp = canManage, sessions }: { a: Account; canManage: boolean; canEdit?: boolean; canHelp?: boolean; sessions: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [mode, setMode] = useState<null | "suspend" | "ban" | "edit">(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState(7);
  const [hide, setHide] = useState(true);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; data?: any }>, okText: string | ((d: any) => string)) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: typeof okText === "function" ? okText(r.data) : okText } : { ok: false, text: r.error ?? "Action impossible." });
      if (r.ok) { setMode(null); setReason(""); router.refresh(); }
    });

  if (!canManage && !canHelp && !canEdit) return <p className="text-sm text-muted">Votre rôle permet de consulter cette fiche, pas de la modifier.</p>;
  if (a.accountStatus === "deleted") return <p className="text-sm text-muted">Compte supprimé : aucune action possible.</p>;
  if (a.accountStatus === "deleting") return <p className="text-sm text-muted">Suppression en cours : utilisez le bandeau en haut de la fiche pour l’annuler ou la terminer.</p>;
  const btn = "w-full rounded-md border px-3 py-2 text-left text-sm font-semibold transition disabled:opacity-50";
  const blocked = a.accountStatus !== "active";
  // « users.edit » sans « users.manage » : toute la fiche, sans suspendre ni bannir.
  if (!canManage && canEdit) return (
    <div className="space-y-2">
      <button type="button" disabled={pending} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => setMode(mode === "edit" ? null : "edit")}>✎ Modifier le profil…</button>
      {mode === "edit" ? <EditProfile a={a} pending={pending} onSave={(patch, ok) => Object.keys(patch).length ? run(() => updateUserAction(a.id, patch), ok) : setMsg({ ok: false, text: ok })} onCancel={() => setMode(null)} /> : null}
      {msg ? <p className={"text-sm font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null}
    </div>
  );
  // Droit limité (commerciaux) : corriger le nom, le numéro et l'e-mail, rien d'autre.
  if (!canManage) return (
    <div className="space-y-2">
      <button type="button" disabled={pending} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => setMode(mode === "edit" ? null : "edit")}>✎ Corriger le nom, le numéro ou l’e-mail…</button>
      {mode === "edit" ? <EditProfile a={a} limited pending={pending} onSave={(patch, ok) => Object.keys(patch).length ? run(() => updateUserAction(a.id, patch), ok) : setMsg({ ok: false, text: ok })} onCancel={() => setMode(null)} /> : null}
      {msg ? <p className={"text-sm font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null}
    </div>
  );

  return (
    <div className="space-y-2">
      {blocked ? (
        <button type="button" disabled={pending} className={`${btn} border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}
          onClick={() => window.confirm("Réactiver ce compte ? Ses annonces masquées par la suspension seront remises en ligne.") && run(() => reactivateUserAction(a.id), (d) => `Compte réactivé (${d?.restored ?? 0} annonce(s) remise(s) en ligne).`)}>
          ✓ Réactiver le compte
        </button>
      ) : (
        <>
          <button type="button" disabled={pending || a.fixedAdmin} className={`${btn} border-amber-300 text-amber-800 hover:bg-amber-50`} onClick={() => setMode(mode === "suspend" ? null : "suspend")}>⏸ Suspendre…</button>
          <button type="button" disabled={pending || a.fixedAdmin} className={`${btn} border-red-300 text-red-700 hover:bg-red-50`} onClick={() => setMode(mode === "ban" ? null : "ban")}>⛔ Bannir…</button>
        </>
      )}

      {mode === "suspend" || mode === "ban" ? (
        <form className={`space-y-2 rounded-md p-3 ring-1 ${mode === "ban" ? "bg-red-50/60 ring-red-200" : "bg-amber-50/60 ring-amber-200"}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (mode === "ban") {
              if (!window.confirm("Bannir ce compte ? Il sera déconnecté partout, ses annonces seront masquées et il ne pourra plus se connecter.")) return;
              run(() => banUserAction(a.id, reason), "Compte banni.");
            } else {
              run(() => suspendUserAction(a.id, { reason, days: days || undefined, hideListings: hide }), "Compte suspendu.");
            }
          }}>
          <label className="block text-xs font-semibold text-slate-600">Motif (envoyé à la personne par e-mail)</label>
          <textarea required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="input text-sm" placeholder="Ex. annonces trompeuses signalées à plusieurs reprises" />
          {mode === "suspend" ? (
            <>
              <label className="block text-xs font-semibold text-slate-600">Durée</label>
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="input text-sm">
                {DURATIONS.map((d) => <option key={d.days} value={d.days}>{d.label}</option>)}
              </select>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Masquer ses annonces pendant la suspension</label>
            </>
          ) : <p className="text-xs text-red-700">Définitif jusqu’à réactivation manuelle. L’accès au back-office est aussi retiré.</p>}
          <div className="flex gap-2">
            <button disabled={pending} className={`rounded-md px-3 py-1.5 text-sm font-semibold text-white ${mode === "ban" ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}>{mode === "ban" ? "Bannir" : "Suspendre"}</button>
            <button type="button" className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-white" onClick={() => setMode(null)}>Annuler</button>
          </div>
        </form>
      ) : null}

      <button type="button" disabled={pending || !sessions} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`}
        onClick={() => window.confirm("Fermer toutes les sessions de ce compte ? La personne devra se reconnecter sur chaque appareil.") && run(() => logoutUserAction(a.id), (d) => `${d?.count ?? 0} session(s) fermée(s).`)}>
        ⎋ Déconnecter partout {sessions ? `(${sessions})` : ""}
      </button>
      <button type="button" disabled={pending} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`}
        onClick={() => run(() => setUserVerifiedAction(a.id, !a.verified), a.verified ? "Badge « Vérifié » retiré." : "Badge « Vérifié » accordé.")}>
        {a.verified ? "✕ Retirer le badge « Vérifié »" : "✔ Accorder le badge « Vérifié »"}
      </button>
      {a.twoFactor ? (
        <button type="button" disabled={pending} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`}
          onClick={() => window.confirm("Réinitialiser la double authentification (téléphone perdu) ? La personne pourra la reconfigurer.") && run(() => resetUser2faAction(a.id), "Double authentification réinitialisée.")}>
          🔐 Réinitialiser la 2FA
        </button>
      ) : null}
      <button type="button" disabled={pending} className={`${btn} border-slate-300 text-slate-700 hover:bg-slate-50`} onClick={() => setMode(mode === "edit" ? null : "edit")}>✎ Modifier le profil…</button>
      {mode === "edit" ? <EditProfile a={a} pending={pending} onSave={(patch, ok) => Object.keys(patch).length ? run(() => updateUserAction(a.id, patch), ok) : setMsg({ ok: false, text: ok })} onCancel={() => setMode(null)} /> : null}

      {msg ? <p className={"text-sm font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null}
    </div>
  );
}

const SOCIALS: [string, string][] = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"]];
const PROFILE_KEYS = ["firstName", "lastName", "phone", "email", "username", "whatsapp", "companyName", "city", "commune", "serviceAreas", "bio", "accountType", "accountSubtype", "accountRole", "facebook", "instagram", "tiktok", "linkedin"] as const;

/** Lit une image choisie sur l'ordinateur, réduite à 800 px (photo de profil). */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("Image illisible."));
    img.src = URL.createObjectURL(file);
  });
}

/** Modifier toute la fiche : identité, téléphone, e-mail, photo, rôle, réseaux sociaux. */
function EditProfile({ a, pending, limited = false, onSave, onCancel }: {
  a: Account; pending: boolean; limited?: boolean; onCancel: () => void;
  onSave: (patch: Record<string, string>, ok: string) => void;
}) {
  const initial = Object.fromEntries(PROFILE_KEYS.map((k) => {
    const x = (a as any)[k];
    return [k, Array.isArray(x) ? x.join(", ") : String(x ?? "")];
  })) as Record<string, string>;
  const [v, setV] = useState<Record<string, string>>(initial);
  const [direct, setDirect] = useState(!!a.emailIssue);
  const [photo, setPhoto] = useState<{ busy: boolean; text?: string; ok?: boolean }>({ busy: false });
  const router = useRouter();
  const def = accountTypeDef(v.accountType);
  const f = (k: string, label: string, type = "text", placeholder?: string) => (
    <label className="block text-xs font-semibold text-slate-600">{label}
      <input type={type} value={v[k]} placeholder={placeholder} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="input mt-0.5 text-sm font-normal" />
    </label>
  );
  const submit = () => {
    const patch: Record<string, string> = {};
    for (const k of PROFILE_KEYS) if (v[k].trim() !== initial[k].trim()) patch[k] = v[k].trim();
    if (!Object.keys(patch).length) return onSave({}, "Rien à modifier.");
    const email = patch.email;
    if (email && direct) patch.emailMode = "direct";
    onSave(patch, email ? (direct ? `Profil enregistré. E-mail remplacé par ${email} (la personne est prévenue sur l’ancienne et la nouvelle adresse).` : `Profil enregistré. Un lien a été envoyé à ${email} : l’adresse changera quand la personne aura confirmé.`) : "Profil enregistré.");
  };
  return (
    <form className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {limited ? null : <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {a.avatarUrl ? <img src={a.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-lg">👤</span>}
        <label className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          {photo.busy ? "Envoi…" : "Changer la photo"}
          <input type="file" accept="image/*" className="hidden" disabled={photo.busy} onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setPhoto({ busy: true });
            try {
              const r = await uploadAvatarAction(a.id, await readImage(file));
              setPhoto({ busy: false, ok: r.ok, text: r.ok ? "Photo enregistrée." : r.error });
              if (r.ok) router.refresh();
            } catch (err: any) { setPhoto({ busy: false, ok: false, text: err?.message ?? "Photo non enregistrée." }); }
          }} />
        </label>
        {photo.text ? <span className={"text-xs " + (photo.ok ? "text-emerald-700" : "text-red-600")}>{photo.text}</span> : null}
      </div>}
      <div className="grid grid-cols-2 gap-2">{f("firstName", "Prénom")}{f("lastName", "Nom")}</div>
      {f("phone", "Téléphone (sert à se connecter)", "tel", "07 00 00 00 00")}
      {a.isAdmin ? <p className="text-xs text-slate-500">Le numéro d’un administrateur ne se change pas ici.</p> : null}
      {f("email", "E-mail", "email")}
      {a.emailIssue ? <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800 ring-1 ring-amber-200">Adresse actuelle : {a.emailIssue}.</p> : null}
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" className="mt-0.5" checked={direct} onChange={(e) => setDirect(e.target.checked)} />
        <span><strong>Remplacer directement</strong> (le client vous a donné la bonne adresse) — sinon la nouvelle adresse ne s’applique qu’après confirmation depuis cette boîte. Le changement est inscrit au journal.</span>
      </label>
      {limited ? f("whatsapp", "WhatsApp", "tel") : <>
      <div className="grid grid-cols-2 gap-2">{f("username", "Identifiant")}{f("whatsapp", "WhatsApp")}</div>
      {f("companyName", "Société / établissement")}
      <div className="grid grid-cols-2 gap-2">{f("city", "Ville")}{f("commune", "Commune")}</div>
      {f("serviceAreas", "Communes et zones couvertes (séparées par des virgules)", "text", "Cocody, Riviera, Bingerville")}
      <label className="block text-xs font-semibold text-slate-600">Présentation
        <textarea value={v.bio} rows={2} onChange={(e) => setV({ ...v, bio: e.target.value })} className="input mt-0.5 text-sm font-normal" />
      </label>
      <label className="block text-xs font-semibold text-slate-600">Type de compte
        <select value={v.accountType} onChange={(e) => setV({ ...v, accountType: e.target.value, accountSubtype: "", accountRole: "" })} className="input mt-0.5 text-sm font-normal">
          {Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {def.subtypes.length ? (
          <label className="block text-xs font-semibold text-slate-600">Activité
            <select value={v.accountSubtype} onChange={(e) => setV({ ...v, accountSubtype: e.target.value })} className="input mt-0.5 text-sm font-normal">
              <option value="">—</option>
              {def.subtypes.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
          </label>
        ) : null}
        {def.roles ? (
          <label className="block text-xs font-semibold text-slate-600">Rôle
            <select value={v.accountRole} onChange={(e) => setV({ ...v, accountRole: e.target.value })} className="input mt-0.5 text-sm font-normal">
              <option value="">—</option>
              {def.roles.map((x) => <option key={x.key} value={x.key}>{x.label.replace(/^J'en suis (le )?/, "").replace(/^propriétaire$/, "Propriétaire").replace(/^gérant$/, "Gérant")}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      <details className="text-xs">
        <summary className="cursor-pointer font-semibold text-slate-600">Informations professionnelles (réseaux sociaux)</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">{SOCIALS.map(([k, l]) => <div key={k}>{f(k, l, "url", "https://")}</div>)}</div>
      </details>
      </>}
      <div className="flex gap-2">
        <button disabled={pending} className="rounded-md bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-800">Enregistrer</button>
        <button type="button" className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-white" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  );
}

/** Fermer la session d'un seul appareil. */
export function SessionRevoke({ accountId, sessionId }: { accountId: string; sessionId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
      onClick={() => start(async () => { const r = await logoutUserAction(accountId, sessionId); if (r.ok) router.refresh(); else window.alert(r.error); })}>
      Fermer
    </button>
  );
}
