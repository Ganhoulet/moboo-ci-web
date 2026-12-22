"use client";

import { useState, useTransition } from "react";
import { fileToDataUri } from "@/lib/file-data-uri";
import { accesBlocAction, deleteBlocAction, imageBlocAction, ordreBlocsAction, saveBlocAction, visibleBlocAction } from "./actions";
import { BlocPreview } from "./preview";
import { ACCES, CIBLES, COULEURS, ETATS, ONGLETS, TYPES, type Bloc, type ContenuData, type Onglet, type TypeBloc } from "./types";

const field = "mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm";
const petit = "rounded-md px-2.5 py-1.5 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-40";

const vide = (onglet: Onglet) => ({
  type: "actualite" as TypeBloc | "systeme", onglet, titre: "", texte: "", image: "", lien: "", lienLibelle: "", couleur: "blue", valeur: "", sous: "", variation: "",
  commune: "", tx: "rent" as "rent" | "sale", segment: "all", jours: 90, communes: "", cible: "tous", debut: "", fin: "", visible: true, acces: "starter",
});
type Form = ReturnType<typeof vide>;
const versForm = (b: Bloc): Form => ({
  type: b.type, onglet: b.onglet, titre: b.titre ?? "", texte: b.texte ?? "", image: b.image ?? "", lien: b.lien ?? "", lienLibelle: b.lienLibelle ?? "", couleur: b.couleur,
  valeur: b.valeur ?? "", sous: b.sous ?? "", variation: b.variation == null ? "" : String(b.variation).replace(".", ","), commune: b.commune ?? "", tx: b.tx, segment: b.segment, jours: b.jours,
  communes: b.communes.join(", "), cible: b.cible, debut: b.debut ?? "", fin: b.fin ?? "", visible: b.visible, acces: b.acces,
});
const nombre = (s: string) => (s.trim() ? Number(s.replace(",", ".").replace("−", "-")) : null);

export function BlocsManager({ data, ouvert }: { data: ContenuData; ouvert?: string }) {
  const depart = data.blocs.find((b) => b.ref === ouvert);
  const [onglet, setOnglet] = useState<Onglet>(depart?.onglet ?? "marche");
  const [edit, setEdit] = useState<{ bloc: Bloc | null; f: Form } | null>(depart ? { bloc: depart, f: versForm(depart) } : null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const blocs = data.blocs.filter((b) => b.onglet === onglet);

  const faire = (p: () => Promise<{ ok: boolean; error?: string }>, ok: string, apres?: () => void) => start(async () => {
    setMsg(null);
    const r = await p();
    setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error ?? "Action impossible." });
    if (r.ok) apres?.();
  });
  const deplacer = (i: number, d: -1 | 1) => {
    const refs = blocs.map((b) => b.ref);
    [refs[i], refs[i + d]] = [refs[i + d], refs[i]];
    faire(() => ordreBlocsAction(onglet, refs), "Ordre enregistré.");
  };
  const set = (p: Partial<Form>) => setEdit((e) => (e ? { ...e, f: { ...e.f, ...p } } : e));
  const envoyerImage = (file?: File) => file && start(async () => {
    setMsg(null);
    try {
      const r = await imageBlocAction(await fileToDataUri(file, 1400));
      if (r.ok) set({ image: r.url! }); else setMsg({ ok: false, text: r.error ?? "Envoi impossible." });
    } catch { setMsg({ ok: false, text: "Image illisible." }); }
  });
  const enregistrer = () => {
    if (!edit) return;
    const { f, bloc } = edit;
    const corps = { ...f, communes: f.communes.split(",").map((s) => s.trim()).filter(Boolean) };
    faire(() => saveBlocAction(bloc?.ref ?? null, corps), bloc ? "Bloc modifié." : "Bloc ajouté en haut de l’onglet.", () => { setOnglet(f.onglet); setEdit(null); });
  };

  const f = edit?.f;
  const sys = f?.type === "systeme";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {ONGLETS.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={onglet === k} onClick={() => setOnglet(k)} className={"rounded-full px-3.5 py-1.5 text-sm font-semibold " + (onglet === k ? "bg-brand-800 text-white" : "bg-white text-ink ring-1 ring-slate-300 hover:bg-slate-50")}>{l}</button>
        ))}
        <button type="button" onClick={() => { setMsg(null); setEdit({ bloc: null, f: vide(onglet) }); }} className="ml-auto rounded-full bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800">+ Ajouter un bloc</button>
      </div>
      {msg ? <p role="status" className={"rounded-md px-3 py-2 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}

      {edit && f ? (
        <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 font-bold text-ink">{sys ? `Titre du bloc « ${edit.bloc?.libelle} »` : edit.bloc ? "Modifier le bloc" : "Nouveau bloc"}</h2>
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="space-y-3">
              {!sys ? (
                <div className="grid gap-2 sm:grid-cols-4">
                  {TYPES.map(([k, l, aide]) => (
                    <button key={k} type="button" aria-pressed={f.type === k} onClick={() => set({ type: k })} className={"rounded-lg p-2.5 text-left text-xs " + (f.type === k ? "bg-brand-50 ring-2 ring-brand-700" : "ring-1 ring-slate-300 hover:bg-slate-50")}>
                      <span className="block text-sm font-bold text-ink">{l}</span><span className="text-muted">{aide}</span>
                    </button>
                  ))}
                </div>
              ) : <p className="text-sm text-muted">Ce bloc est calculé par Moboo. Vous pouvez changer son titre et son sous-titre ; laissez vide pour garder ceux d’origine.</p>}

              <label className="block text-sm font-medium">{sys ? "Titre" : "Titre *"}<input className={field} value={f.titre} maxLength={120} placeholder={sys ? edit.bloc?.libelle : "Ex. : Les loyers montent à Cocody"} onChange={(e) => set({ titre: e.target.value })} /></label>

              {f.type === "chiffre" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-sm font-medium">Chiffre *<input className={field} value={f.valeur} maxLength={40} placeholder="Ex. : 350 000 F ou 7,2 %" onChange={(e) => set({ valeur: e.target.value })} /></label>
                  <label className="text-sm font-medium">Variation en %<input className={field} value={f.variation} inputMode="decimal" placeholder="Ex. : 4,5 ou -3" onChange={(e) => set({ variation: e.target.value })} /></label>
                  <label className="text-sm font-medium">Précision<input className={field} value={f.sous} maxLength={120} placeholder="Ex. : loyer moyen, 3 pièces" onChange={(e) => set({ sous: e.target.value })} /></label>
                </div>
              ) : null}
              {f.type === "graphique" ? (
                <div className="grid gap-3 sm:grid-cols-4">
                  <label className="text-sm font-medium">Commune<input className={field} value={f.commune} placeholder="Vide = toutes" onChange={(e) => set({ commune: e.target.value })} /></label>
                  <label className="text-sm font-medium">Prix<select className={field} value={f.tx} onChange={(e) => set({ tx: e.target.value as "rent" | "sale" })}><option value="rent">Loyers</option><option value="sale">Prix de vente</option></select></label>
                  <label className="text-sm font-medium">Type de bien<select className={field} value={f.segment} onChange={(e) => set({ segment: e.target.value })}>{Object.entries(data.segments).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                  <label className="text-sm font-medium">Période<select className={field} value={f.jours} onChange={(e) => set({ jours: Number(e.target.value) })}><option value={30}>1 mois</option><option value={90}>3 mois</option><option value={180}>6 mois</option><option value={365}>1 an</option></select></label>
                </div>
              ) : null}

              <label className="block text-sm font-medium">{sys ? "Sous-titre" : "Texte"}<textarea className={field} rows={sys ? 2 : 4} maxLength={sys ? 300 : 2000} value={f.texte} onChange={(e) => set({ texte: e.target.value })} /></label>

              {!sys ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-medium">Lien du bouton{f.type === "lien" ? " *" : ""}<input className={field} type="url" value={f.lien} placeholder="https://…" onChange={(e) => set({ lien: e.target.value })} /></label>
                    <label className="text-sm font-medium">Texte du bouton<input className={field} value={f.lienLibelle} maxLength={60} placeholder="En savoir plus" onChange={(e) => set({ lienLibelle: e.target.value })} /></label>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-medium">Image<input type="file" accept="image/*" className="mt-1 block w-full text-xs" onChange={(e) => envoyerImage(e.target.files?.[0])} />{f.image ? <button type="button" className="mt-1 text-xs font-semibold text-red-700" onClick={() => set({ image: "" })}>Retirer l’image</button> : null}</label>
                    <label className="text-sm font-medium">Couleur<select className={field} value={f.couleur} onChange={(e) => set({ couleur: e.target.value })}>{COULEURS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                  </div>
                  <fieldset className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
                    <legend className="sr-only">Où, pour qui et quand</legend>
                    <label className="text-sm font-medium">Onglet<select className={field} value={f.onglet} onChange={(e) => set({ onglet: e.target.value as Onglet })}>{ONGLETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                    <label className="text-sm font-medium">Pour qui<select className={field} value={f.cible} onChange={(e) => set({ cible: e.target.value })}>{CIBLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                    <label className="text-sm font-medium sm:col-span-2">Communes visées<input className={field} value={f.communes} placeholder="Ex. : Cocody, Marcory (vide = toutes)" onChange={(e) => set({ communes: e.target.value })} /><span className="text-xs font-normal text-muted">Seuls les professionnels qui travaillent dans ces communes verront le bloc.</span></label>
                    <label className="text-sm font-medium">À partir du<input type="date" className={field} value={f.debut} onChange={(e) => set({ debut: e.target.value })} /></label>
                    <label className="text-sm font-medium">Jusqu’au (compris)<input type="date" className={field} value={f.fin} onChange={(e) => set({ fin: e.target.value })} /></label>
                    <label className="text-sm font-medium sm:col-span-2">Forfait nécessaire<select className={field} value={f.acces} onChange={(e) => set({ acces: e.target.value })}>{ACCES.map(([k, l]) => <option key={k} value={k}>{accesTexte(k, l)}</option>)}</select><span className="text-xs font-normal text-muted">Avec un forfait plus petit, le professionnel voit seulement le titre et un cadenas.</span></label>
                  </fieldset>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.visible} onChange={(e) => set({ visible: e.target.checked })} /> Afficher dans l’application</label>
                </>
              ) : null}
              <div className="flex gap-2">
                <button type="button" disabled={busy || (!sys && !f.titre.trim())} onClick={enregistrer} className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{busy ? "Un instant…" : "Enregistrer"}</button>
                <button type="button" onClick={() => setEdit(null)} className="rounded-md px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Annuler</button>
              </div>
            </div>
            {!sys ? (
              <aside><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Aperçu</p>
                <div className="rounded-xl bg-slate-100 p-3"><BlocPreview b={{ ...f, variation: nombre(f.variation), legende: edit.bloc?.legende, serie: edit.bloc?.type === "graphique" && edit.bloc.commune === (f.commune || null) && edit.bloc.tx === f.tx && edit.bloc.segment === f.segment && edit.bloc.jours === f.jours ? edit.bloc.serie : undefined }} /></div>
              </aside>
            ) : null}
          </div>
        </section>
      ) : null}

      <PaiementsNote paiements={data.paiements} payants={data.blocs.some((b) => b.acces !== "starter")} />
      <ol className="space-y-2">
        {blocs.map((b, i) => (
          <li key={b.ref} className={"flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 " + (b.etat === "en_ligne" ? "" : "opacity-75")}>
            <div className="flex flex-col gap-1">
              <button type="button" aria-label={`Monter « ${b.titre ?? b.libelle} »`} disabled={busy || i === 0} onClick={() => deplacer(i, -1)} className={petit}>↑</button>
              <button type="button" aria-label={`Descendre « ${b.titre ?? b.libelle} »`} disabled={busy || i === blocs.length - 1} onClick={() => deplacer(i, 1)} className={petit}>↓</button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{b.titre ?? b.libelle} <span className={"ml-1 rounded-full px-2 py-0.5 text-xs font-semibold " + ETATS[b.etat][1]}>{ETATS[b.etat][0]}</span></p>
              <p className="text-xs text-muted">
                {b.type === "systeme" ? "Bloc Moboo, calculé automatiquement" : [TYPES.find(([k]) => k === b.type)?.[1], CIBLES.find(([k]) => k === b.cible)?.[1], b.communes.length ? b.communes.join(", ") : "toutes les communes",
                  b.debut || b.fin ? `${b.debut ? `du ${fr(b.debut)} ` : ""}${b.fin ? `jusqu’au ${fr(b.fin)}` : ""}`.trim() : null].filter(Boolean).join(" · ")}
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">Accès
              <select aria-label={`Forfait nécessaire pour « ${b.titre ?? b.libelle} »`} disabled={busy} value={b.acces} onChange={(e) => { const [, l] = ACCES.find(([k]) => k === e.target.value)!; faire(() => accesBlocAction(b.ref, e.target.value), `« ${b.titre ?? b.libelle} » : ${accesTexte(e.target.value, l).toLowerCase()}.`); }}
                className={"rounded-md border px-2 py-1.5 text-xs font-bold " + (b.acces === "starter" ? "border-slate-300 bg-white text-slate-700" : "border-amber-400 bg-amber-50 text-amber-900")}>
                {ACCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {b.type !== "systeme" || b.titrable ? <button type="button" disabled={busy} onClick={() => { setMsg(null); setEdit({ bloc: b, f: versForm(b) }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={petit}>Modifier</button> : null}
              <button type="button" disabled={busy} onClick={() => faire(() => visibleBlocAction(b.ref, !b.visible), b.visible ? "Bloc masqué." : "Bloc affiché.")} className={petit}>{b.visible ? "Masquer" : "Afficher"}</button>
              {b.type !== "systeme" ? <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Supprimer « ${b.titre} » ?`)) faire(() => deleteBlocAction(b.ref), "Bloc supprimé.", () => setEdit((e) => (e?.bloc?.ref === b.ref ? null : e))); }} className={petit + " text-red-700"}>Supprimer</button> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const accesTexte = (k: string, l: string) => (k === "starter" ? "Gratuit : visible par tous" : k === "enterprise" ? "Enterprise seulement" : `À partir du forfait ${l}`);

/** Rappelle quand les forfaits s'appliquent vraiment : ils dépendent des réglages de paiement de Moboo Pro. */
function PaiementsNote({ paiements, payants }: { paiements?: Record<string, boolean>; payants: boolean }) {
  if (!paiements) return null;
  const lien = <a href="/admin/application/forfaits-pro" className="font-semibold underline">Forfaits Moboo Pro</a>;
  if (!paiements.enabled) return <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200"><b>Paiements désactivés :</b> tous les blocs restent ouverts à tout le monde, même les blocs payants. Réglage dans {lien}.</p>;
  const gratuits = [["agency", "agences"], ["agent", "agents"], ["owner", "propriétaires"]].filter(([k]) => paiements[k] === false).map(([, l]) => l);
  return (
    <div className="space-y-1 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
      <p>Un bloc payant s’affiche fermé, avec son titre et un cadenas, pour les forfaits plus petits. Le bandeau des prix reste gratuit.</p>
      {gratuits.length ? <p>Paiement non demandé aux {gratuits.join(" et ")} : ils voient tout. Réglage dans {lien}.</p> : null}
      {payants ? <p>Sur les anciennes versions de l’application, un bloc payant apparaît vide au lieu d’afficher le cadenas.</p> : null}
    </div>
  );
}

const fr = (s: string) => new Date(s).toLocaleDateString("fr-FR", { timeZone: "UTC" });
