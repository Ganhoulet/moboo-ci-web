"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { chooseCommuneAction, refreshCommunesAction, stepCommunesAction, type CommuneRow, type CommunesData } from "@/app/admin/immobilier/communes/actions";

const n = (v: number) => v.toLocaleString("fr-FR");
const box = "rounded-lg bg-white p-4 ring-1 ring-slate-200";
const PAGE = 50;

function Row({ x, children }: { x: CommuneRow; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      {x.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={x.photo} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-md object-cover" />
      ) : <span className="h-12 w-16 shrink-0 rounded-md bg-slate-100" />}
      <div className="min-w-0 flex-1 basis-60">
        <Link href={`/admin/immobilier/${x.id}`} className="line-clamp-2 font-semibold text-ink hover:underline">{x.title}</Link>
        <p className="text-xs text-muted">Aujourd’hui : {[x.quartier, x.commune, x.city].filter(Boolean).join(", ")}{x.online ? "" : " · hors ligne"}</p>
      </div>
      {children}
    </li>
  );
}

export function CommunesReview({ data }: { data: CommunesData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [shown, setShown] = useState(PAGE);
  const check = data.check.filter((x) => !done.includes(x.id));

  const all = async (kind: "apply" | "undo") => {
    if (!window.confirm(kind === "apply" ? `Remplir la commune de ${n(data.sure.length)} annonces ? Vous pourrez annuler.` : "Remettre les zones d’avant ? Les annonces modifiées depuis ne changent pas.")) return;
    setBusy(true);
    let total = 0;
    try {
      for (let i = 0; i < 100; i++) {
        const r = await stepCommunesAction(kind);
        if (!r.ok) { setMsg({ ok: false, text: `${r.error} ${total ? `${n(total)} annonces déjà traitées.` : ""}` }); return; }
        total += r.updated ?? 0;
        setMsg({ ok: true, text: `${n(total)} annonces traitées${r.remaining ? `, encore ${n(r.remaining)}…` : "."}` });
        if (!r.remaining || !r.updated) break;
      }
    } catch {
      setMsg({ ok: false, text: `Connexion coupée. ${n(total)} annonces déjà traitées : vous pouvez relancer.` });
    } finally {
      await refreshCommunesAction().catch(() => undefined);
      setBusy(false);
      router.refresh();
    }
  };
  const choose = async (x: CommuneRow, body: { choice?: number; commune?: string; skip?: boolean }) => {
    setBusy(true);
    try {
      const r = await chooseCommuneAction(x.id, body);
      if (r.ok) setDone((d) => [...d, x.id]);
      setMsg(r.ok ? { ok: true, text: `« ${x.title} » : c’est noté.` } : { ok: false, text: r.error ?? "Erreur." });
    } catch {
      setMsg({ ok: false, text: "Connexion coupée. Réessayez." });
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Annonces sans commune", data.missing], ["Retrouvées, sûres", data.sure.length], ["À vérifier", check.length], ["Introuvables", data.unknown]].map(([label, v]) => (
          <div key={label} className={box}><p className="text-xs text-muted">{label}</p><p className="font-display text-2xl font-black text-ink">{n(Number(v))}</p></div>
        ))}
      </div>
      <p className="text-xs text-muted">Une annonce à Yamoussoukro, Assinie ou Grand-Bassam n’a pas besoin de commune : sa ville suffit.</p>
      {msg ? <p role="status" className={"rounded-lg p-3 text-sm " + (msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p> : null}

      <section className={box}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-bold text-ink">Communes sûres ({n(data.sure.length)})</h2>
          <div className="ml-auto flex flex-wrap gap-2">
            {data.applied ? <button type="button" disabled={busy} onClick={() => all("undo")} className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 disabled:opacity-40">Annuler ({n(data.applied)})</button> : null}
            {data.sure.length ? <button type="button" disabled={busy} onClick={() => all("apply")} className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">{busy ? "Un instant…" : `Remplir les ${n(data.sure.length)}`}</button> : null}
          </div>
        </div>
        <p className="mt-2 flex flex-wrap gap-1.5">{data.byCommune.map((c) => <span key={c.label} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink">{c.label} {n(c.n)}</span>)}</p>
        {data.sure.length ? (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Voir les annonces</summary>
            <ul className="mt-2 divide-y divide-slate-100">
              {data.sure.slice(0, shown).map((x) => <Row key={x.id} x={x}><span className="text-sm font-bold text-emerald-700">→ {[x.choices[0].label, x.choices[0].to.city !== x.city ? x.choices[0].to.city : null].filter(Boolean).join(", ")}</span><span className="text-xs text-muted">lu dans : {x.choices[0].why}</span></Row>)}
            </ul>
            {shown < data.sure.length ? <button type="button" onClick={() => setShown((s) => s + PAGE)} className="mt-2 text-sm font-semibold text-ink underline">Afficher plus</button> : null}
          </details>
        ) : <p className="mt-2 text-sm text-muted">Rien à remplir.</p>}
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold text-ink">À vérifier ({n(check.length)})</h2>
        <p className="text-sm text-muted">Deux lieux cités, une ville hors d’Abidjan, ou seulement la carte ou la description : choisissez.</p>
        {check.length ? (
          <ul className="mt-2 divide-y divide-slate-100">
            {check.map((x) => (
              <Row key={x.id} x={x}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {x.choices.map((c, i) => <button key={c.label} type="button" disabled={busy} title={`Lu dans : ${c.why}`} onClick={() => choose(x, { choice: i })} className="rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{c.label} <span className="font-normal opacity-80">({c.why})</span></button>)}
                  <select aria-label={`Autre commune pour ${x.title}`} disabled={busy} value="" onChange={(e) => e.target.value && choose(x, { commune: e.target.value })} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
                    <option value="">Autre…</option>{data.communes.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <button type="button" disabled={busy} onClick={() => choose(x, { skip: true })} className="rounded-md px-2 py-1.5 text-xs font-semibold text-muted ring-1 ring-slate-300 disabled:opacity-40">Laisser ainsi</button>
                </div>
              </Row>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">Tout est vérifié.</p>}
      </section>
    </div>
  );
}
