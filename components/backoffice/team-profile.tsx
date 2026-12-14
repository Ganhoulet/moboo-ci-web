"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SiteAccount } from "@/lib/api";
import { compressAvatar } from "@/components/profile-form";
import { uploadImageAction } from "@/app/mon-espace/actions";
import { confirmTeamEmailAction, saveTeamIdentityAction, saveTeamPrefsAction, sendTeamEmailCodeAction } from "@/app/admin/profil/actions";
import { DEFAULT_PREFS, MENUS, TEXTS, THEMES, type AdminPrefs } from "@/lib/bo-theme";

type Msg = { ok: boolean; text: string } | null;
const Note = ({ msg }: { msg: Msg }) => (msg ? <p role="status" className={"mt-3 text-sm font-medium " + (msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p> : null);
const CARD = "mt-6 rounded-2xl bg-white p-5 shadow-card sm:p-6";
const BTN = "rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-60";

export function TeamProfile({ account: a, inTeam }: { account: SiteAccount; inTeam: boolean }) {
  return (
    <>
      <Identity a={a} />
      <EmailCard current={a.email} />
      <Look initial={{ ...DEFAULT_PREFS, ...a.team?.prefs }} inTeam={inTeam} />
    </>
  );
}

function Identity({ a }: { a: SiteAccount }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ firstName: a.firstName ?? "", lastName: a.lastName ?? "", username: a.username ?? "", whatsapp: a.whatsapp ?? "", bio: a.bio ?? "", jobTitle: a.team?.jobTitle ?? "" });
  const [avatar, setAvatar] = useState(a.avatarUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f, v: string) => { setF((x) => ({ ...x, [k]: v })); setMsg(null); };

  const save = (photo = avatar) => start(async () => {
    const r = await saveTeamIdentityAction({ ...f, avatarUrl: photo });
    setMsg(r.ok ? { ok: true, text: "Profil enregistré." } : { ok: false, text: r.error ?? "Enregistrement impossible." });
    if (r.ok) router.refresh();
  });

  async function pick(x?: File) {
    if (!x) return;
    setUploading(true); setMsg(null);
    try {
      const r = await uploadImageAction(await compressAvatar(x), "avatar");
      if (r.ok && r.url) { setAvatar(r.url); setMsg({ ok: true, text: "Photo prête : enregistrez pour la garder." }); }
      else setMsg({ ok: false, text: r.error ?? "Envoi impossible." });
    } catch { setMsg({ ok: false, text: "Cette image n’a pas pu être lue." }); }
    setUploading(false);
  }

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      <input className="input" value={f[k]} onChange={(e) => set(k, e.target.value)} {...props} />
    </label>
  );
  const name = [f.firstName, f.lastName].filter(Boolean).join(" ") || a.phone;

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-800 font-display text-2xl font-bold text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold text-ink">{name}</p>
          <p className="text-sm text-muted">{[f.jobTitle, a.adminRole?.name].filter(Boolean).join(" · ")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={uploading} onClick={() => file.current?.click()} className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-60">{uploading ? "Envoi…" : avatar ? "Changer la photo" : "Ajouter une photo"}</button>
            {avatar ? <button type="button" onClick={() => { setAvatar(""); setMsg({ ok: true, text: "Photo retirée : enregistrez pour confirmer." }); }} className="px-2 text-sm font-semibold text-slate-500 hover:text-red-600">Retirer</button> : null}
          </div>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {field("firstName", "Prénom", { maxLength: 60, autoComplete: "given-name" })}
        {field("lastName", "Nom", { maxLength: 60, autoComplete: "family-name" })}
        {field("jobTitle", "Fonction", { maxLength: 80, placeholder: "Ex. Responsable marketing" })}
        {field("username", "Nom d’utilisateur", { autoCapitalize: "none", spellCheck: false, maxLength: 30 })}
        {field("whatsapp", "WhatsApp", { inputMode: "tel", placeholder: "07 00 00 00 00" })}
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-ink">Téléphone de connexion</span>
          <input className="input bg-slate-50 text-muted" value={a.phone} disabled />
        </label>
      </div>
      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-semibold text-ink">Présentation</span>
        <textarea className="input min-h-[90px]" maxLength={1500} value={f.bio} onChange={(e) => set("bio", e.target.value)} />
        <span className="mt-1 block text-xs text-muted">Votre photo, votre nom, WhatsApp et cette présentation peuvent être vus par les clients que vous suivez.</span>
      </label>
      <button type="button" onClick={() => save()} disabled={pending || uploading} className={"mt-5 " + BTN}>{pending ? "Enregistrement…" : "Enregistrer mon profil"}</button>
      <Note msg={msg} />
    </section>
  );
}

function EmailCard({ current }: { current: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();

  const send = () => start(async () => {
    const to = email.trim().toLowerCase();
    const r = await sendTeamEmailCodeAction(to);
    if (r.ok) setSentTo(to);
    setMsg(r.ok ? { ok: true, text: `Code envoyé à ${to}.` } : { ok: false, text: r.error ?? "Envoi impossible." });
  });
  const confirm = () => start(async () => {
    const r = await confirmTeamEmailAction(sentTo!, code);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "Code incorrect." });
    setSentTo(null); setEmail(""); setCode(""); setMsg({ ok: true, text: "Nouvelle adresse enregistrée." });
    router.refresh();
  });

  return (
    <section className={CARD}>
      <h2 className="font-display text-lg font-bold text-ink">Adresse e-mail</h2>
      <p className="mt-1 text-sm text-muted">Actuelle : <strong className="text-ink">{current ?? "aucune"}</strong>. Vos codes de connexion peuvent y être envoyés : un code confirme donc la nouvelle adresse avant de remplacer l’ancienne.</p>
      {sentTo ? (
        <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
          <label className="block"><span className="mb-1 block text-sm font-semibold text-ink">Code reçu</span>
            <input className="input w-40 tracking-[0.2em]" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <button type="submit" disabled={pending} className={BTN}>Confirmer</button>
          <button type="button" onClick={() => { setSentTo(null); setCode(""); setMsg(null); }} className="py-2.5 text-sm font-semibold text-slate-500 hover:text-ink">Annuler</button>
        </form>
      ) : (
        <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label className="block min-w-[240px] flex-1"><span className="mb-1 block text-sm font-semibold text-ink">Nouvelle adresse</span>
            <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button type="submit" disabled={pending} className={BTN}>{pending ? "Envoi…" : "Recevoir le code"}</button>
        </form>
      )}
      <Note msg={msg} />
    </section>
  );
}

function Look({ initial, inTeam }: { initial: AdminPrefs; inTeam: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  // Appliqué tout de suite : la page se redessine avec le choix.
  const choose = (k: keyof AdminPrefs, v: string) => {
    const before = p;
    setP({ ...p, [k]: v }); setMsg(null);
    start(async () => {
      const r = await saveTeamPrefsAction({ [k]: v });
      if (r.ok) router.refresh();
      else { setP(before); setMsg({ ok: false, text: r.error ?? "Enregistrement impossible." }); }
    });
  };
  const group = (k: keyof AdminPrefs, label: string, choices: readonly (readonly string[])[]) => (
    <fieldset className="mt-5">
      <legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map(([v, name, color]) => (
          <button key={v} type="button" aria-pressed={p[k] === v} disabled={pending} onClick={() => choose(k, v)}
            className={"inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold " + (p[k] === v ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:bg-slate-50")}>
            {color ? <span className="h-4 w-4 rounded-full ring-1 ring-slate-300" style={{ background: color }} /> : null}{name}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <section className={CARD}>
      <h2 className="font-display text-lg font-bold text-ink">Apparence</h2>
      <p className="mt-1 text-sm text-muted">Pour vous seulement, sur tous vos appareils. « Automatique » suit le réglage clair ou sombre de votre appareil.</p>
      {group("theme", "Thème", THEMES)}
      {inTeam ? null : group("menu", "Couleur du menu", MENUS)}
      {group("text", "Taille du texte", TEXTS)}
      <Note msg={msg} />
    </section>
  );
}
