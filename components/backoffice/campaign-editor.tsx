"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { smsCounter } from "@/lib/sms";
import { previewAction, saveCampaignAction, sendCampaignAction, testCampaignAction, type Campaign, type Preview } from "@/app/admin/centre-marketing/campagnes/actions";
import type { Templates } from "@/app/admin/centre-commercial/actions";

const TYPES: [string, string][] = [["particulier", "Particuliers"], ["proprietaire", "Propriétaires"], ["agent", "Agents"], ["entreprise", "Agences / entreprises"], ["etablissement", "Établissements (meublés, espaces)"]];
const CHANNELS: [Campaign["channel"], string, string][] = [
  ["email", "E-mail", "Comptes, clients ou hôtes ayant une adresse e-mail"],
  ["whatsapp", "WhatsApp", "Modèle approuvé par Meta (comptes, clients, hôtes)"],
  ["sms", "SMS", "Texte court, tous les téléphones (comptes, clients, hôtes)"],
  ["push", "Notification push", "Hôtes des applications Moboo Resi / Moboo Event"],
];

const SOURCES: [NonNullable<Campaign["audience"]["source"]>, string, string][] = [
  ["site", "Comptes du site", "Agents, agences, propriétaires, particuliers…"],
  ["clients", "Clients ayant réservé", "Résidences et espaces réservés via Moboo.ci"],
  ["hosts", "Hôtes Moboo Resi / Event", "Propriétaires et gérants des applications"],
];

const input = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm";
const label = "text-xs font-semibold uppercase tracking-wide text-muted";

/** Éditeur de campagne : canal, segment (nombre de destinataires en direct), message, test, envoi. */
export function CampaignEditor({ initial, variables, templates }: { initial: Campaign; variables: Record<string, string>; templates?: Templates | null }) {
  const router = useRouter();
  const [c, setC] = useState<Campaign>(initial);
  const [count, setCount] = useState<Preview | null>(null);
  const [testTo, setTestTo] = useState("");
  const [when, setWhen] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const a = c.audience;
  const set = (p: Partial<Campaign>) => setC({ ...c, ...p });
  const setA = (p: Partial<Campaign["audience"]>) => setC({ ...c, audience: { ...c.audience, ...p } });

  // Nombre de destinataires, recalculé après chaque changement de segment.
  useEffect(() => {
    const t = setTimeout(async () => setCount(await previewAction({ channel: c.channel, audience: c.audience, pushApp: c.pushApp, body: c.channel === "sms" ? c.body : "", waTemplate: c.waTemplate })), 400);
    return () => clearTimeout(t);
  // Le texte compte pour les SMS (longueur), le modèle pour WhatsApp (catégorie) : le coût en dépend.
  }, [c.channel, c.audience, c.pushApp, c.waTemplate, c.channel === "sms" ? c.body : ""]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const r = await saveCampaignAction(c);
    if (!r.ok) setMsg({ ok: false, text: r.error ?? "Erreur" });
    return r;
  };

  const approved = (templates?.items ?? []).filter((t) => t.status === "APPROVED" && t.category !== "AUTHENTICATION");
  const tpl = approved.find((t) => t.name === c.waTemplate && t.language === c.waLanguage);
  /** Modèle choisi dans la liste : langue, nombre de variables et valeurs conseillées remplis. */
  const chooseTemplate = (key: string) => {
    const t = approved.find((x) => `${x.name}|${x.language}` === key);
    if (!t) return set({ waTemplate: "", waVars: [] });
    const advice = templates?.suggestions.find((x) => x.name === t.name)?.vars ?? [];
    set({ waTemplate: t.name, waLanguage: t.language, waVars: Array.from({ length: t.variables }, (_, i) => advice[i] ?? (i === 0 ? "{{prenom}}" : "")) });
  };
  const e = count?.estimate;
  const money = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} FCFA`;
  const tooDear = !!e && e.left !== null && e.cost > e.left;

  const varsHelp = (
    <p className="text-[11px] text-muted">
      Variables : {Object.keys(variables).filter((k) => c.channel === "whatsapp" || k !== "lien_desinscription").map((k) => <code key={k} className="mr-1 rounded bg-slate-100 px-1" title={variables[k]}>{`{{${k}}}`}</code>)}
      · valeur si vide : <code className="rounded bg-slate-100 px-1">{"{{commune|votre quartier}}"}</code>
    </p>
  );

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <label className={label} htmlFor="cname">Nom de la campagne (interne)</label>
          <input id="cname" value={c.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex. Relance propriétaires Cocody — octobre" className={input} />
          <p className={label}>Canal</p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {CHANNELS.map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => set({ channel: k })}
                className={"rounded-lg p-3 text-left ring-1 " + (c.channel === k ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-slate-200 hover:bg-slate-50")}>
                <p className="font-semibold text-ink">{l}</p><p className="text-xs text-muted">{d}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-display font-bold text-ink">Destinataires</h2>
          {c.channel === "push" ? (
            <div className="flex gap-2">
              {(["resi", "event"] as const).map((app) => (
                <button key={app} type="button" onClick={() => set({ pushApp: app })} className={"rounded-md px-3 py-2 text-sm font-semibold ring-1 " + (c.pushApp === app ? "bg-ink text-white ring-ink" : "bg-white ring-slate-300")}>
                  Hôtes {app === "resi" ? "Moboo Resi" : "Moboo Event"}
                </button>
              ))}
            </div>
          ) : (
            <>
            <div className="grid gap-2 sm:grid-cols-3">
              {SOURCES.map(([k, l, d]) => (
                <button key={k} type="button" onClick={() => setC({ ...c, audience: k === "site" ? {} : k === "clients" ? { source: k, clientKind: "all" } : { source: k, hostApp: "all" } })}
                  className={"rounded-lg p-3 text-left ring-1 " + ((a.source ?? "site") === k ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-slate-200 hover:bg-slate-50")}>
                  <p className="text-sm font-semibold text-ink">{l}</p><p className="text-xs text-muted">{d}</p>
                </button>
              ))}
            </div>
            {a.source === "clients" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">Ont réservé
                  <select value={a.clientKind ?? "all"} onChange={(e) => setA({ clientKind: e.target.value as "stay" | "event" | "all" })} className={input}>
                    <option value="all">Une résidence ou un espace</option><option value="stay">Une résidence meublée</option><option value="event">Un espace événementiel</option>
                  </select>
                </label>
                <label className="text-sm">Réservation dans les derniers (jours, facultatif)<input type="number" min={1} value={a.bookedWithinDays ?? ""} onChange={(e) => setA({ bookedWithinDays: Number(e.target.value) || undefined })} className={input} /></label>
                <p className="text-[11px] text-muted sm:col-span-2">Seuls les clients qui ont réservé <strong>via Moboo.ci</strong> (site, application) sont visés : les clients que les hôtes saisissent eux-mêmes dans leur application restent les leurs. Une réservation annulée ne compte pas.</p>
              </div>
            ) : a.source === "hosts" ? (
              <div className="flex flex-wrap gap-2">
                {([["all", "Tous les hôtes"], ["resi", "Moboo Resi (résidences)"], ["event", "Moboo Event (espaces)"]] as const).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setA({ hostApp: k })} className={"rounded-md px-3 py-2 text-sm font-semibold ring-1 " + ((a.hostApp ?? "all") === k ? "bg-ink text-white ring-ink" : "bg-white ring-slate-300")}>{l}</button>
                ))}
              </div>
            ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className={label}>Types de compte</p>
                {TYPES.map(([k, l]) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={a.accountTypes?.includes(k) ?? false} onChange={(e) => setA({ accountTypes: e.target.checked ? [...(a.accountTypes ?? []), k] : (a.accountTypes ?? []).filter((x) => x !== k) })} /> {l}
                  </label>
                ))}
                <p className="text-[11px] text-muted">Rien de coché : tous les types.</p>
              </div>
              <div className="space-y-2">
                <div>
                  <label className={label} htmlFor="places">Villes ou communes</label>
                  <input id="places" value={(a.places ?? []).join(", ")} onChange={(e) => setA({ places: e.target.value.split(",").map((x) => x.trimStart()).filter((x, i, arr) => x || i === arr.length - 1) })} placeholder="Cocody, Yopougon, Bouaké" className={input} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm">Vérifiés
                    <select value={a.verified ?? "any"} onChange={(e) => setA({ verified: e.target.value as "yes" | "no" | "any" })} className={input}><option value="any">Peu importe</option><option value="yes">Oui</option><option value="no">Non</option></select>
                  </label>
                  <label className="text-sm">Annonces en ligne
                    <select value={a.listings ?? "any"} onChange={(e) => setA({ listings: e.target.value as "with" | "without" | "any" })} className={input}><option value="any">Peu importe</option><option value="with">Au moins une</option><option value="without">Aucune</option></select>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <label>Inscrits depuis moins de (j)<input type="number" min={1} value={a.signedUpWithinDays ?? ""} onChange={(e) => setA({ signedUpWithinDays: Number(e.target.value) || undefined })} className={input} /></label>
                  <label>Inactifs depuis (j)<input type="number" min={1} value={a.inactiveDays ?? ""} onChange={(e) => setA({ inactiveDays: Number(e.target.value) || undefined })} className={input} /></label>
                  <label>Actifs ces (j)<input type="number" min={1} value={a.activeWithinDays ?? ""} onChange={(e) => setA({ activeWithinDays: Number(e.target.value) || undefined })} className={input} /></label>
                </div>
              </div>
            </div>
            )}
            </>
          )}
        </section>

        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-display font-bold text-ink">Message</h2>
          {c.channel === "whatsapp" ? (
            <>
              <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900 ring-1 ring-amber-200">WhatsApp n’accepte, pour les messages d’information, que des modèles approuvés à l’avance par Meta. Choisissez le modèle, puis vérifiez la valeur de chaque variable.</p>
              {approved.length ? (
                <label className="block text-sm font-semibold text-ink">Modèle approuvé
                  <select value={tpl ? `${tpl.name}|${tpl.language}` : ""} onChange={(ev) => chooseTemplate(ev.target.value)} className={input + " mt-1 font-normal"}>
                    <option value="">Choisir un modèle…</option>
                    {approved.map((t) => <option key={`${t.name}|${t.language}`} value={`${t.name}|${t.language}`}>{t.name} ({t.category === "UTILITY" ? "service" : "publicité"})</option>)}
                  </select>
                </label>
              ) : templates ? <p className="text-sm text-slate-700">{templates.ok ? "Aucun modèle de campagne n’est encore approuvé par Meta." : `Modèles non lus : ${templates.error}`} Les textes conseillés sont dans <a href="/admin/centre-commercial/whatsapp" className="font-semibold text-brand-800 underline">Centre commercial › WhatsApp</a>.</p> : null}
              {tpl ? <p className="whitespace-pre-line rounded-lg bg-emerald-50 p-3 text-sm text-slate-800 ring-1 ring-emerald-200">{tpl.body.replace(/\{\{(\d+)\}\}/g, (m, n) => c.waVars[Number(n) - 1] || m)}</p> : null}
              <div className={"grid grid-cols-[2fr_1fr] gap-2" + (tpl ? " hidden" : "")}>
                <input value={c.waTemplate} onChange={(e) => set({ waTemplate: e.target.value.trim() })} placeholder="Nom du modèle (ex. moboo_relance_proprietaires)" className={input + " font-mono"} />
                <input value={c.waLanguage} onChange={(e) => set({ waLanguage: e.target.value })} placeholder="Langue (fr)" className={input} />
              </div>
              {(c.waVars.length ? c.waVars : [""]).map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-10 text-xs text-muted">{`{{${i + 1}}}`}</span>
                  <input value={v} onChange={(e) => { const w = [...(c.waVars.length ? c.waVars : [""])]; w[i] = e.target.value; set({ waVars: w }); }} placeholder={i === 0 ? "{{prenom}}" : ""} className={input} />
                </div>
              ))}
              <button type="button" onClick={() => set({ waVars: [...(c.waVars.length ? c.waVars : [""]), ""] })} className="text-xs font-semibold text-brand-700">+ Variable</button>
            </>
          ) : c.channel === "sms" ? (
            <>
              <textarea value={c.body} onChange={(e) => set({ body: e.target.value })} rows={4} maxLength={600}
                placeholder="Moboo.ci: {{prenom}}, -20 % sur les résidences ce week-end ! Réservez: moboo.ci/meubles" className={input} />
              <p className="text-[11px] text-muted">{smsCounter(c.body)}. Commencez par « Moboo.ci: » pour être reconnu. Les accents rares (ê, ç, ’…) sont simplifiés pour rester à 160 caractères par SMS, et un lien « STOP » de désinscription est ajouté (réglable dans Canaux d’envoi).</p>
            </>
          ) : (
            <>
              <input value={c.subject} onChange={(e) => set({ subject: e.target.value })} placeholder={c.channel === "push" ? "Titre de la notification" : "Objet de l’e-mail"} className={input} />
              <textarea value={c.body} onChange={(e) => set({ body: e.target.value })} rows={c.channel === "push" ? 3 : 9} maxLength={c.channel === "push" ? 300 : undefined}
                placeholder={c.channel === "push" ? "Texte (300 caractères au plus)" : "Bonjour {{prenom}},\n\nVotre message… (laissez une ligne vide entre les paragraphes)"} className={input} />
              <input value={c.link} onChange={(e) => set({ link: e.target.value.trim() })} placeholder={c.channel === "push" ? "Lien ouvert au toucher (facultatif, https://…)" : "Lien du bouton « En savoir plus » (facultatif, https://…)"} className={input} />
              {c.channel === "email" ? <p className="text-[11px] text-muted">Un lien « Ne plus recevoir ces e-mails » est ajouté automatiquement en bas de chaque e-mail.</p> : null}
            </>
          )}
          {varsHelp}
        </section>
      </div>

      <aside className="space-y-4">
        <div className="sticky top-4 space-y-4">
          <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className={label}>Destinataires</p>
            <p className="font-display text-3xl font-extrabold text-ink">{count ? count.count.toLocaleString("fr-FR") : "…"}</p>
            {count?.excluded ? <p className="text-xs text-muted">{count.excluded} exclus (désinscrits ou sans adresse)</p> : null}
            {count?.sample.length ? <p className="mt-1 text-xs text-muted">Ex. : {count.sample.map((s) => s.nom).filter(Boolean).slice(0, 4).join(", ")}…</p> : null}
          </div>
          {e ? (
            <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className={label}>Coût estimé</p>
              <p className="font-display text-3xl font-extrabold text-ink">{e.priced ? money(e.cost) : "Inconnu"}</p>
              <p className="text-xs text-muted">{!e.priced ? "Indiquez le prix d’un SMS dans Centre commercial › Budget." : c.channel === "sms" ? `${e.units.toLocaleString("fr-FR")} SMS à ${money(e.unit)}` : `${money(e.unit)} par personne`}</p>
              {e.left !== null ? <p className={"mt-1 text-xs " + (tooDear ? "font-semibold text-red-700" : "text-muted")}>{tooDear ? `Trop cher : il reste ${money(Math.floor(e.left))} sur le budget du mois.` : `Il reste ${money(Math.floor(e.left))} sur le budget du mois.`}</p> : null}
              {e.days > 1 && e.perDay ? <p className="mt-1 text-xs text-muted">Envoi étalé sur environ {e.days} jours ({e.perDay.toLocaleString("fr-FR")} personnes par jour).</p> : null}
            </div>
          ) : null}
          <div className="space-y-2 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className={label}>Envoi de test</p>
            <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder={c.channel === "email" ? "votre@email.ci" : c.channel === "push" ? "Téléphone d’un hôte" : "07 07 12 34 56"} className={input} />
            <button type="button" disabled={pending || !testTo} onClick={() => start(async () => { const r = await testCampaignAction(c, testTo); setMsg({ ok: r.ok, text: r.ok ? "Test envoyé." : `Échec : ${r.error}` }); })}
              className="w-full rounded-md bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50">Envoyer un test</button>
          </div>
          <div className="space-y-2 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <button type="button" disabled={pending} onClick={() => start(async () => { const r = await save(); if (r.ok) { setMsg({ ok: true, text: "Brouillon enregistré." }); if (!c.id && r.id) router.replace(`/admin/centre-marketing/campagnes/${r.id}`); } })}
              className="w-full rounded-md bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Enregistrer le brouillon</button>
            <label className="block text-xs text-muted">Programmer pour (facultatif)
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={input} />
            </label>
            <button type="button" disabled={pending || !count?.count || tooDear}
              onClick={() => {
                const price = e?.priced ? `\nCoût estimé : ${money(e.cost)}.` : "";
                if (!confirm(when ? `Programmer l’envoi à ${count?.count} destinataires ?${price}` : `Envoyer maintenant à ${count?.count} destinataires ?${price}`)) return;
                start(async () => {
                  const r = await save();
                  if (!r.ok || !r.id) return;
                  const s = await sendCampaignAction(r.id, when ? new Date(when).toISOString() : null);
                  if (s.ok) router.push(`/admin/centre-marketing/campagnes/${r.id}`); else setMsg({ ok: false, text: s.error ?? "Erreur" });
                });
              }}
              className="w-full rounded-md bg-brand-700 px-3 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50">{when ? "Programmer l’envoi" : "Envoyer maintenant"}</button>
          </div>
          {msg ? <p className={"rounded-md p-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}
        </div>
      </aside>
    </div>
  );
}
