"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { smsCounter } from "@/lib/sms";
import { previewAction, saveCampaignAction, sendCampaignAction, testCampaignAction, type Campaign, type Preview } from "@/app/admin/centre-marketing/campagnes/actions";
import type { Templates } from "@/app/admin/centre-commercial/actions";
import { CAMPAIGN_PRESETS, type CampaignPreset } from "@/lib/campaign-presets";
import { ListingPicker } from "./listing-picker";
import { AB_METRIC_LABEL, FOLLOW_LABEL } from "@/lib/campaign-follow";

const KINDS: [string, string][] = [["rent", "Location"], ["sale", "Vente"], ["land", "Terrain"], ["furnished", "Meublé"], ["event", "Espace"]];
const splitPlaces = (v: string) => v.split(",").map((x) => x.trimStart()).filter((x, i, arr) => x || i === arr.length - 1);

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
  ["seekers", "Personnes qui cherchent", "Demandes déposées et recherches enregistrées"],
];

const input = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm";
const AB_CHANNELS: Campaign["channel"][] = ["email", "whatsapp"];
const label = "text-xs font-semibold uppercase tracking-wide text-muted";

/** Éditeur de campagne : canal, segment (nombre de destinataires en direct), message, test, envoi. */
export function CampaignEditor({ initial, variables, templates, parent }: { initial: Campaign; variables: Record<string, string>; templates?: Templates | null; parent?: { id: string; name: string; channel: string } | null }) {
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
  const [preset, setPreset] = useState<CampaignPreset | null>(null);
  /** Texte d'une campagne prête pour un canal (le canal choisi reste le même). */
  const presetText = (p: CampaignPreset, channel: Campaign["channel"]): Partial<Campaign> =>
    channel === "sms" ? { body: p.sms } : channel === "whatsapp" ? { waTemplate: p.whatsapp.template, waLanguage: "fr", waVars: p.whatsapp.vars, waButtons: p.whatsapp.buttons ?? [], waHeader: p.whatsapp.header ?? "" }
      : { subject: p.email.subject, body: p.email.body, link: p.email.link ?? c.link };
  const applyPreset = (p: CampaignPreset) => {
    setPreset(p);
    setC({ ...c, name: c.name || `${p.public} — ${p.title}`, audience: p.audience, ...presetText(p, c.channel === "push" ? "email" : c.channel), ...(c.channel === "push" ? { channel: "email" } : {}) });
  };
  const ids = c.listingIds ?? [];
  const followup = a.source === "followup";
  const chosen = a.source === "accounts";
  const ab = (c.abPercent ?? 0) > 0;
  const v = c.abVariant ?? {};
  const setV = (p: Partial<NonNullable<Campaign["abVariant"]>>) => set({ abVariant: { ...v, ...p } });
  /** Allumer le test : message B prérempli avec le message A (à modifier). */
  const toggleAb = (on: boolean) => set(on
    ? { abPercent: 20, abHours: 4, abMetric: c.channel === "email" ? "click" : "read", abVariant: c.channel === "email" ? { subject: c.subject, body: c.body } : { waTemplate: "", waLanguage: c.waLanguage || "fr", waVars: [] } }
    : { abPercent: 0, abVariant: null });

  // Nombre de destinataires, recalculé après chaque changement de segment.
  useEffect(() => {
    const t = setTimeout(async () => setCount(await previewAction({ channel: c.channel, audience: c.audience, pushApp: c.pushApp, body: c.channel === "sms" ? c.body : "", waTemplate: c.waTemplate, listingIds: ids })), 400);
    return () => clearTimeout(t);
  // Le texte compte pour les SMS (longueur), le modèle pour WhatsApp (catégorie) : le coût en dépend.
  }, [c.channel, c.audience, c.pushApp, c.waTemplate, c.channel === "sms" ? c.body : "", ids.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const s = templates?.suggestions.find((x) => x.name === t.name);
    const shape = t.shape;
    set({
      waTemplate: t.name, waLanguage: t.language, waVars: Array.from({ length: t.variables }, (_, i) => advice[i] ?? (i === 0 ? "{{prenom}}" : "")),
      waButtons: (shape?.buttons ?? []).map((b, i) => (b.dynamic ? s?.buttons?.[i] ?? c.waButtons?.[i] ?? "" : "")),
      waHeader: shape?.header === "IMAGE" ? c.waHeader || "auto" : "",
    });
  };
  const shape = tpl?.shape;
  const withPhoto = (count?.listings ?? []).filter((l) => l.photoOk).length;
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
        {!c.id ? (
          <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div>
              <h2 className="font-display font-bold text-ink">Partir d’une campagne prête</h2>
              <p className="text-xs text-muted">Destinataires et texte remplis pour vous, selon le canal choisi. Relisez-les avant l’envoi.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {CAMPAIGN_PRESETS.map((p) => (
                <button key={p.key} type="button" onClick={() => applyPreset(p)} aria-pressed={preset?.key === p.key}
                  className={"rounded-lg p-3 text-left ring-1 " + (preset?.key === p.key ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-slate-200 hover:bg-slate-50")}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{p.public}</p>
                  <p className="text-sm font-semibold text-ink">{p.title}</p>
                </button>
              ))}
            </div>
            {preset ? <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-700">{preset.hint}{preset.listings ? " Choisissez les biens plus bas." : ""}{c.channel === "whatsapp" ? ` Modèle WhatsApp conseillé : « ${preset.whatsapp.template} ».` : ""}</p> : null}
          </section>
        ) : null}
        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <label className={label} htmlFor="cname">Nom de la campagne (interne)</label>
          <input id="cname" value={c.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex. Relance propriétaires Cocody — octobre" className={input} />
          <p className={label}>Canal</p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {CHANNELS.map(([k, l, d]) => (
              <button key={k} type="button" disabled={(followup || chosen) && k === "push"} onClick={() => set({ channel: k, ...(preset && k !== "push" ? presetText(preset, k) : {}), ...(!AB_CHANNELS.includes(k) ? { abPercent: 0 } : {}) })}
                className={"rounded-lg p-3 text-left ring-1 disabled:opacity-40 " + (c.channel === k ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-slate-200 hover:bg-slate-50")}>
                <p className="font-semibold text-ink">{l}</p><p className="text-xs text-muted">{d}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-display font-bold text-ink">Destinataires</h2>
          {followup ? (
            <div className="space-y-2 rounded-md bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
              <p><strong>Relance</strong> de {parent ? <a href={`/admin/centre-marketing/campagnes/${parent.id}`} className="font-semibold underline">« {parent.name} »</a> : "la campagne d’origine"} : les personnes qui {FOLLOW_LABEL[a.followIf ?? "all"]}.</p>
              <p className="text-xs">L’adresse (e-mail ou téléphone) est reprise de leur compte : vous pouvez relancer par un autre canal. Les désinscrits sont toujours exclus. Laissez au moins 24 h aux gens pour ouvrir ou lire avant de relancer.</p>
            </div>
          ) : chosen ? (
            <div className="space-y-2 rounded-md bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
              <p><strong>{(a.accountIds ?? []).length.toLocaleString("fr-FR")} compte(s) choisi(s)</strong> dans <a href="/admin/utilisateurs" className="font-semibold underline">Utilisateurs</a>.</p>
              <p className="text-xs">Les adresses sont relues au moment de l’envoi ; les comptes suspendus et les désinscrits sont exclus.</p>
              <button type="button" onClick={() => window.confirm("Remplacer cette liste par un public par critères ?") && setC({ ...c, audience: {} })} className="text-xs font-semibold text-sky-800 underline">Choisir un autre public</button>
            </div>
          ) : c.channel === "push" ? (
            <div className="flex gap-2">
              {(["resi", "event"] as const).map((app) => (
                <button key={app} type="button" onClick={() => set({ pushApp: app })} className={"rounded-md px-3 py-2 text-sm font-semibold ring-1 " + (c.pushApp === app ? "bg-ink text-white ring-ink" : "bg-white ring-slate-300")}>
                  Hôtes {app === "resi" ? "Moboo Resi" : "Moboo Event"}
                </button>
              ))}
            </div>
          ) : (
            <>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {SOURCES.map(([k, l, d]) => (
                <button key={k} type="button" onClick={() => setC({ ...c, audience: k === "site" ? {} : k === "clients" ? { source: k, clientKind: "all" } : k === "seekers" ? { source: k, seekKind: "any", seekWithinDays: 90 } : { source: k, hostApp: "all" } })}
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
            ) : a.source === "seekers" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">Cherchent
                  <select value={a.seekKind ?? "any"} onChange={(e) => setA({ seekKind: e.target.value as "rent" | "sale" | "furnished" | "any" })} className={input}>
                    <option value="any">À louer, à acheter ou un meublé</option><option value="rent">À louer</option><option value="sale">À acheter</option><option value="furnished">Un meublé</option>
                  </select>
                </label>
                <label className="text-sm">Villes, communes ou quartiers
                  <input value={(a.places ?? []).join(", ")} onChange={(e) => setA({ places: splitPlaces(e.target.value) })} placeholder="Cocody, Riviera, Yopougon" className={input} />
                </label>
                <label className="text-sm">Budget à partir de (FCFA)<input type="number" min={0} step={5000} value={a.budgetMin ?? ""} onChange={(e) => setA({ budgetMin: Number(e.target.value) || undefined })} className={input} /></label>
                <label className="text-sm">Budget jusqu’à (FCFA)<input type="number" min={0} step={5000} value={a.budgetMax ?? ""} onChange={(e) => setA({ budgetMax: Number(e.target.value) || undefined })} className={input} /></label>
                <label className="text-sm">Demandes des derniers (jours)<input type="number" min={1} value={a.seekWithinDays ?? 90} onChange={(e) => setA({ seekWithinDays: Number(e.target.value) || undefined })} className={input} /></label>
                <p className="self-end text-[11px] text-muted">Demandes « Je cherche » et recherches enregistrées avec alerte. Chaque personne reçoit ce qu’elle cherche dans {"{{recherche}}"} et le lien de sa recherche dans {"{{lien_recherche}}"}.</p>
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
                  <input id="places" value={(a.places ?? []).join(", ")} onChange={(e) => setA({ places: splitPlaces(e.target.value) })} placeholder="Cocody, Yopougon, Bouaké" className={input} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm">Vérifiés
                    <select value={a.verified ?? "any"} onChange={(e) => setA({ verified: e.target.value as "yes" | "no" | "any" })} className={input}><option value="any">Peu importe</option><option value="yes">Oui</option><option value="no">Non</option></select>
                  </label>
                  <label className="text-sm">Annonces en ligne
                    <select value={a.listings ?? "any"} onChange={(e) => setA({ listings: e.target.value as "with" | "without" | "any" })} className={input}><option value="any">Peu importe</option><option value="with">Au moins une</option><option value="without">Aucune</option></select>
                  </label>
                </div>
                <div>
                  <p className="text-sm">Ont en ligne au moins un bien de type</p>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    {KINDS.map(([k, l]) => (
                      <label key={k} className="flex items-center gap-1.5 text-sm">
                        <input type="checkbox" checked={a.listingKinds?.includes(k as never) ?? false} onChange={(e) => setA({ listingKinds: (e.target.checked ? [...(a.listingKinds ?? []), k] : (a.listingKinds ?? []).filter((x) => x !== k)) as typeof a.listingKinds })} /> {l}
                      </label>
                    ))}
                  </div>
                  <input value={(a.listingPlaces ?? []).join(", ")} onChange={(e) => setA({ listingPlaces: splitPlaces(e.target.value) })} placeholder="Situé à… (commune ou quartier, facultatif)" aria-label="Lieu des biens" className={input + " mt-1"} />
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
              {shape?.header === "IMAGE" ? (
                <div className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
                  <p className="text-sm font-semibold text-ink">Image d’en-tête</p>
                  <label className="flex items-center gap-2 text-sm"><input type="radio" checked={c.waHeader === "auto"} onChange={() => set({ waHeader: "auto" })} /> Photo du 1er bien mis en avant</label>
                  <label className="flex items-center gap-2 text-sm"><input type="radio" checked={c.waHeader !== "auto"} onChange={() => set({ waHeader: "" })} /> Une image à cette adresse :</label>
                  {c.waHeader !== "auto" ? <input value={c.waHeader ?? ""} onChange={(e) => set({ waHeader: e.target.value.trim() })} placeholder="https://… (JPEG ou PNG)" className={input} /> : null}
                  {c.waHeader === "auto" && !withPhoto ? <p className="text-xs font-semibold text-amber-800">Choisissez un bien avec une photo JPEG ou PNG plus bas.</p> : null}
                </div>
              ) : null}
              {shape?.buttons.some((b) => b.dynamic) ? (
                <div className="space-y-2 rounded-md bg-slate-50 p-3 ring-1 ring-slate-200">
                  <p className="text-sm font-semibold text-ink">Boutons</p>
                  {shape.buttons.map((b, i) => b.dynamic ? (
                    <label key={i} className="block text-sm">« {b.text} » : <code className="text-xs">{b.url}</code>
                      <input value={c.waButtons?.[i] ?? ""} onChange={(e) => { const w = [...(c.waButtons ?? [])]; while (w.length <= i) w.push(""); w[i] = e.target.value; set({ waButtons: w }); }} placeholder="{{bien_chemin}}" className={input + " font-mono"} />
                    </label>
                  ) : null)}
                  <p className="text-[11px] text-muted">Seule la fin du lien change ({"{{1}}"}). {"{{bien_chemin}}"} : la fiche du 1er bien ; {"{{chemin_recherche}}"} : la recherche de la personne.</p>
                </div>
              ) : null}
              {shape?.cards ? <p className={"rounded-md p-3 text-sm ring-1 " + (withPhoto >= shape.cards ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-amber-200")}>Carrousel de {shape.cards} cartes : une par bien mis en avant (photo, titre, prix, commune, bouton vers la fiche). {withPhoto >= shape.cards ? `${withPhoto} biens prêts.` : `Choisissez au moins ${shape.cards} biens avec photo JPEG ou PNG (${withPhoto} pour l’instant).`}</p> : null}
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
        {AB_CHANNELS.includes(c.channel) ? (
          <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={ab} onChange={(ev) => toggleAb(ev.target.checked)} />
              <span><span className="font-display font-bold text-ink">Tester deux messages</span>
                <span className="block text-xs text-muted">Une petite partie des destinataires reçoit le message A, une autre le message B. Après le délai choisi, le reste reçoit automatiquement celui qui a le mieux marché.</span></span>
            </label>
            {ab ? (
              <>
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-sm">Part testée
                    <select value={c.abPercent} onChange={(ev) => set({ abPercent: Number(ev.target.value) })} className={input}>
                      {[10, 20, 30, 50].map((n) => <option key={n} value={n}>{n} % (moitié A, moitié B)</option>)}
                    </select>
                  </label>
                  <label className="text-sm">Choix du meilleur après
                    <select value={c.abHours ?? 4} onChange={(ev) => set({ abHours: Number(ev.target.value) })} className={input}>
                      {[2, 4, 12, 24, 48].map((n) => <option key={n} value={n}>{n} h</option>)}
                    </select>
                  </label>
                  <label className="text-sm">Le meilleur est celui qui a le plus de
                    <select value={c.abMetric || (c.channel === "email" ? "click" : "read")} onChange={(ev) => set({ abMetric: ev.target.value })} className={input} disabled={c.channel === "whatsapp"}>
                      {(c.channel === "email" ? ["click", "open"] : ["read"]).map((m) => <option key={m} value={m}>{AB_METRIC_LABEL[m]}</option>)}
                    </select>
                  </label>
                </div>
                <p className="text-sm font-semibold text-ink">Message B</p>
                {c.channel === "email" ? (
                  <>
                    <input value={v.subject ?? ""} onChange={(ev) => setV({ subject: ev.target.value })} placeholder="Objet B" className={input} />
                    <textarea value={v.body ?? ""} onChange={(ev) => setV({ body: ev.target.value })} rows={6} placeholder="Texte B" className={input} />
                    <p className="text-[11px] text-muted">Changez surtout l’objet : c’est lui qui fait ouvrir. Les clics se mesurent sur le bouton et les biens mis en avant. Certaines messageries ouvrent les e-mails toutes seules : les clics sont la mesure la plus sûre.</p>
                  </>
                ) : (
                  <>
                    <select value={v.waTemplate ? `${v.waTemplate}|${v.waLanguage ?? "fr"}` : ""} onChange={(ev) => {
                      const t = approved.find((x) => `${x.name}|${x.language}` === ev.target.value);
                      const advice = templates?.suggestions.find((x) => x.name === t?.name)?.vars ?? [];
                      setV(t ? { waTemplate: t.name, waLanguage: t.language, waVars: Array.from({ length: t.variables }, (_, i) => advice[i] ?? c.waVars[i] ?? "") } : { waTemplate: "", waVars: [] });
                    }} className={input}>
                      <option value="">Choisir le modèle B…</option>
                      {approved.map((t) => <option key={`${t.name}|${t.language}`} value={`${t.name}|${t.language}`}>{t.name}</option>)}
                    </select>
                    {(v.waVars ?? []).map((x, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-10 text-xs text-muted">{`{{${i + 1}}}`}</span>
                        <input value={x} onChange={(ev) => { const w = [...(v.waVars ?? [])]; w[i] = ev.target.value; setV({ waVars: w }); }} className={input} />
                      </div>
                    ))}
                    <p className="text-[11px] text-muted">Le modèle B doit avoir la même forme que le A (image, boutons) : seuls le texte et les variables changent. Il peut aussi être le même modèle avec d’autres variables.</p>
                  </>
                )}
              </>
            ) : null}
          </section>
        ) : null}
        {c.channel !== "push" ? <ListingPicker ids={ids} chosen={count?.listings ?? []} onChange={(v) => set({ listingIds: v })} whatsapp={c.channel === "whatsapp"} /> : null}
      </div>

      <aside className="space-y-4">
        <div className="sticky top-4 space-y-4">
          <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className={label}>Destinataires</p>
            <p className="font-display text-3xl font-extrabold text-ink">{count ? count.count.toLocaleString("fr-FR") : "…"}</p>
            {count?.excluded ? <p className="text-xs text-muted">{count.excluded} exclus (désinscrits ou sans adresse)</p> : null}
            {count?.sample.length ? <p className="mt-1 text-xs text-muted">Ex. : {count.sample.map((s) => s.nom).filter(Boolean).slice(0, 4).join(", ")}…</p> : null}
            {count?.sample[0]?.recherche ? <p className="mt-1 text-xs text-muted">{count.sample[0].nom} cherche {count.sample[0].recherche}.</p> : null}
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
                const price = (e?.priced ? `\nCoût estimé : ${money(e.cost)}.` : "") + (ab ? `\nTest : ${c.abPercent} % reçoivent A ou B, le reste reçoit le meilleur après ${c.abHours ?? 4} h.` : "");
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
