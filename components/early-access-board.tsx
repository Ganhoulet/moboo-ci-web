"use client";

import { useMemo, useState, useTransition } from "react";
import { earlyAccessDeleteAction, earlyAccessStatusAction, earlyAccessWhatsappAction, type EarlyAccessRequest } from "@/app/admin/application/actions";
import { gmailListForPlay } from "@/lib/app-stores";

const STATUS: Record<EarlyAccessRequest["status"], [string, string]> = {
  new: ["Nouvelle", "bg-amber-100 text-amber-900"],
  contacted: ["Contactée", "bg-sky-100 text-sky-900"],
  added: ["Ajoutée aux testeurs", "bg-emerald-100 text-emerald-800"],
  rejected: ["Refusée", "bg-slate-200 text-slate-700"],
};
const PLATFORM: Record<string, string> = { android: "Android", ios: "iPhone" };

/** D'où vient l'inscription (`source` du formulaire). */
const SOURCE: Record<string, string> = {
  "landing-app": "Page Application", "landing-app-bas": "Page Application (bas)", "pied-de-page": "Pied de page", accueil: "Accueil", publier: "Page Publier",
};
/** `group` : lien du groupe Google des testeurs (vide : l'équipe ajoute les adresses à la main). */
type Links = { android: string; ios: string; group: string };

const inviteText = (r: EarlyAccessRequest, links: Links) => {
  if (r.platform !== "ios" && links.group) return `Bonjour ${r.name}, merci pour votre inscription à l’accès anticipé de l’app Moboo.ci. Deux étapes, avec l’adresse ${r.email} :\n1. Rejoignez le groupe des testeurs : ${links.group}\n2. Installez l’application : ${links.android}`;
  if (r.platform !== "ios") return `Bonjour ${r.name}, merci pour votre inscription à l’accès anticipé de l’app Moboo.ci. Votre adresse ${r.email} est ajoutée aux testeurs. ${links.android ? `Installez l’application ici : ${links.android}` : "Nous vous envoyons le lien d’installation très vite."}`;
  return links.ios
    ? `Bonjour ${r.name}, l’app Moboo.ci est disponible sur iPhone. Installez-la ici : ${links.ios}`
    : `Bonjour ${r.name}, merci pour votre inscription à l’app Moboo.ci sur iPhone. Nous vous prévenons dès sa sortie sur l’App Store.`;
};
const waLink = (r: EarlyAccessRequest, links: Links) => {
  const n = r.phone.replace(/\D/g, "");
  const to = n.length === 10 && n.startsWith("0") ? `225${n}` : n; // numéro ivoirien sans indicatif
  return `https://wa.me/${to}?text=${encodeURIComponent(inviteText(r, links))}`;
};
/** Ouvre la messagerie de l'équipe avec le message prêt : rien ne part tout seul. */
const mailLink = (r: EarlyAccessRequest, links: Links) =>
  `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent("Votre accès à l’application Moboo.ci")}&body=${encodeURIComponent(inviteText(r, links))}`;

export function EarlyAccessBoard({ items, whatsapp, links }: { items: EarlyAccessRequest[]; whatsapp: string; links: Links }) {
  const [platform, setPlatform] = useState<"" | "android" | "ios">("");
  const [status, setStatus] = useState<"" | EarlyAccessRequest["status"]>("");
  const [copied, setCopied] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [wa, setWa] = useState(whatsapp);
  const [pending, start] = useTransition();

  const shown = useMemo(() => items.filter((r) => (!platform || (r.platform ?? "android") === platform) && (!status || r.status === status)), [items, platform, status]);
  const toPlay = useMemo(() => gmailListForPlay(items), [items]);
  const count = (p: string) => items.filter((r) => (r.platform ?? "android") === p).length;

  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(null), 2500); }
    catch { setErr("Copie impossible : sélectionnez le texte à la main."); }
  };
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await fn(); setErr(r.ok ? null : r.error ?? "Erreur."); });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Demandes", items.length], ["Nouvelles", items.filter((r) => r.status === "new").length], ["Android", count("android")], ["iPhone", count("ios")]].map(([l, v]) => (
          <div key={String(l)} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{l}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-ink">{v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">E-mails à inscrire sur Google Play</h2>
            <p className="text-xs text-muted">Demandes Android pas encore ajoutées (ni refusées), une adresse par ligne{links.group ? ". Avec le groupe Google, chacun le rejoint seul : cette liste sert seulement à ajouter quelqu’un vous-même au groupe." : " : à coller dans Play Console › Test fermé › Testeurs."}</p>
          </div>
          <button type="button" disabled={!toPlay.length} onClick={() => copy(toPlay.join("\n"), "play")}
            className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-50">
            {copied === "play" ? "✓ Copié" : `Copier les ${toPlay.length} e-mail(s)`}
          </button>
        </div>
        {toPlay.length ? <textarea readOnly value={toPlay.join("\n")} rows={Math.min(6, toPlay.length)} className="input mt-3 font-mono text-xs" aria-label="E-mails à inscrire" /> : null}
      </section>

      {!links.android ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Le lien d’installation Android n’est pas renseigné : les messages WhatsApp et e-mail partent sans lien. Collez le lien du test fermé (Play Console › Test fermé › Testeurs), et le lien du groupe Google si vous en avez un, dans <a href="/admin/application/reglages" className="font-semibold underline">Réglages › Boutiques</a>, sans cocher le lien direct.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {([["", "Toutes plateformes"], ["android", "Android"], ["ios", "iPhone"]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setPlatform(k)} className={"rounded-full px-3.5 py-1.5 font-semibold " + (platform === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>{l}</button>
        ))}
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="input w-auto py-1.5 text-sm" aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      {err ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200" role="alert">{err}</p> : null}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        {shown.length ? (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-muted">
              <tr><th className="px-4 py-2">Nom</th><th className="px-4 py-2">Téléphone</th><th className="px-4 py-2">E-mail</th><th className="px-4 py-2">Plateforme</th><th className="px-4 py-2">Origine</th><th className="px-4 py-2">Date</th><th className="px-4 py-2">Statut</th><th className="px-4 py-2"></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 font-semibold text-ink">{r.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><a href={waLink(r, links)} target="_blank" rel="noopener noreferrer" className="text-brand-800 hover:underline" title="Écrire sur WhatsApp">{r.phone}</a></td>
                  <td className="px-4 py-3"><button type="button" onClick={() => copy(r.email, r.id)} className="text-left hover:underline" title="Copier l’adresse">{copied === r.id ? "✓ Copié" : r.email}</button></td>
                  <td className="px-4 py-3">{PLATFORM[r.platform ?? "android"]}</td>
                  <td className="px-4 py-3 text-slate-600">{SOURCE[r.source] ?? r.source}{r.message ? <span className="mt-0.5 block max-w-[16rem] text-xs text-muted">{r.message}</span> : null}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{new Date(r.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className="px-4 py-3">
                    <select value={r.status} disabled={pending} onChange={(e) => run(() => earlyAccessStatusAction(r.id, e.target.value as EarlyAccessRequest["status"]))}
                      className={"rounded-full border-0 px-2.5 py-1 text-xs font-semibold " + STATUS[r.status][1]} aria-label={`Statut de ${r.name}`}>
                      {Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <a href={waLink(r, links)} target="_blank" rel="noopener noreferrer" className="mr-3 text-xs font-semibold text-brand-800 hover:underline">WhatsApp</a>
                    <a href={mailLink(r, links)} className="mr-3 text-xs font-semibold text-brand-800 hover:underline">E-mail</a>
                    <button type="button" disabled={pending} onClick={() => { if (confirm(`Supprimer la demande de ${r.name} ? Action définitive.`)) run(() => earlyAccessDeleteAction(r.id)); }}
                      className="text-xs font-semibold text-slate-500 hover:text-red-600">Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="p-8 text-center text-sm text-muted">Aucune demande pour l’instant.</p>}
      </div>

      <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-ink">Numéro WhatsApp de l’équipe</h2>
        <p className="text-xs text-muted">Après l’inscription, le visiteur nous envoie sur ce numéro un message pré-rédigé (nom, numéro, e-mail, plateforme).</p>
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => earlyAccessWhatsappAction(wa)); }}>
          <input value={wa} onChange={(e) => setWa(e.target.value)} className="input w-60" inputMode="tel" placeholder="2250700000000" aria-label="Numéro WhatsApp" />
          <button disabled={pending} className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-60">Enregistrer</button>
        </form>
      </section>
    </div>
  );
}
