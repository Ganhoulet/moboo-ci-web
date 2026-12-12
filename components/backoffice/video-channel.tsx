"use client";

import { useEffect, useRef, useState } from "react";
import {
  markSharedAction, requestBrandAction,
  type BrandState, type CaptionNetwork, type ChannelVideo, type Network,
} from "@/app/admin/canal-videos/actions";

const NETWORKS: { key: Network; label: string }[] = [
  { key: "tiktok", label: "TikTok" },
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
];
const CAPTIONS: { key: CaptionNetwork; label: string }[] = [...NETWORKS, { key: "whatsapp", label: "WhatsApp" }];

const date = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
const mmss = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "—");

/** Bouton « Télécharger avec filigrane » : prépare la copie (1 à 3 min la première fois), puis la télécharge. */
export function BrandDownload({ initial, request, compact = false }: {
  initial: BrandState;
  request: () => Promise<{ ok: true; brand: BrandState } | { ok: false; error: string }>;
  compact?: boolean;
}) {
  const [state, setState] = useState<BrandState>(initial);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Prévue pour la nuit : rien à attendre à l'écran (on peut cliquer pour la demander tout de suite).
  const night = state.status === "queued" && !!state.night;
  const waiting = state.status === "processing" || (state.status === "queued" && !night);
  const [asked, setAsked] = useState(false);

  async function ask(manual: boolean) {
    setError(null);
    const r = await request();
    if (!r.ok) { setError(r.error); return; }
    setState(r.brand);
    if (manual) setAsked(true);
    if (manual && r.brand.status === "ready" && r.brand.url) window.open(r.brand.url, "_blank", "noopener");
  }

  // Pendant la préparation, on redemande l'état toutes les 8 secondes (sans relancer le travail).
  useEffect(() => {
    if (!waiting) return;
    timer.current = setTimeout(() => void ask(false), 8000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const btn = "inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold";
  return (
    <div className={compact ? "" : "space-y-1"}>
      {state.status === "ready" && state.url ? (
        <a href={state.url} target="_blank" rel="noopener" className={btn + " bg-brand-700 text-white hover:bg-brand-800"}>
          ⬇ Télécharger avec filigrane
        </a>
      ) : (
        <button type="button" disabled={waiting} onClick={() => void ask(true)}
          className={btn + " bg-brand-700 text-white hover:bg-brand-800 disabled:cursor-wait disabled:opacity-60"}>
          {waiting ? "⏳ Préparation de la copie…" : state.status === "failed" ? "↻ Réessayer la copie" : "⬇ Télécharger avec filigrane"}
        </button>
      )}
      {waiting && !compact ? <p className="text-[11px] text-muted">Quelques minutes la première fois (une vidéo à la fois), ensuite immédiat.</p> : null}
      {night ? (
        <p className="text-[11px] text-muted">
          {asked ? "Limite de 5 copies par jour atteinte : celle-ci sera prête demain matin." : "Prévue cette nuit : prête demain matin. Cliquez pour l’avoir maintenant."}
        </p>
      ) : null}
      {state.status === "failed" && !error ? <p className="text-[11px] text-red-700">La dernière préparation a échoué.</p> : null}
      {error ? <p className="text-[11px] text-red-700">{error}</p> : null}
    </div>
  );
}

/** Choix du réseau + « Copier le texte de publication ». */
export function CaptionCopy({ captions }: { captions: Record<CaptionNetwork, string> }) {
  const [net, setNet] = useState<CaptionNetwork>("tiktok");
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(captions[net]); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* presse-papiers refusé */ }
  }
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {CAPTIONS.map((c) => (
          <button key={c.key} type="button" onClick={() => setNet(c.key)}
            className={"rounded-full px-2.5 py-0.5 text-[11px] font-semibold " + (net === c.key ? "bg-ink text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
            {c.label}
          </button>
        ))}
      </div>
      <pre className="max-h-28 overflow-auto whitespace-pre-wrap rounded-md bg-slate-50 p-2 font-sans text-[11px] leading-snug text-slate-700 ring-1 ring-slate-200">{captions[net]}</pre>
      <button type="button" onClick={() => void copy()} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">
        {copied ? "✓ Texte copié" : "📋 Copier le texte de publication"}
      </button>
    </div>
  );
}

function SharedBoxes({ id, initial }: { id: string; initial: ChannelVideo["shared"] }) {
  const [shared, setShared] = useState(initial);
  const [busy, setBusy] = useState<Network | null>(null);
  async function toggle(n: Network) {
    setBusy(n);
    const r = await markSharedAction(id, n, !shared[n]);
    if (r.ok && r.shared) setShared(r.shared);
    setBusy(null);
  }
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      <span className="font-semibold text-slate-600">Publiée sur :</span>
      {NETWORKS.map((n) => (
        <label key={n.key} className="flex items-center gap-1" title={shared[n.key] ? `Cochée le ${date(shared[n.key]!.at)}` : undefined}>
          <input type="checkbox" checked={!!shared[n.key]} disabled={busy === n.key} onChange={() => void toggle(n.key)} />
          {n.label}
        </label>
      ))}
    </div>
  );
}

/** Une carte par vidéo : aperçu, annonce, annonceur, et les trois gestes de l'équipe. */
export function VideoChannel({ items }: { items: ChannelVideo[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  if (!items.length) return <p className="rounded-lg bg-white p-8 text-center text-sm text-muted ring-1 ring-slate-200">Aucune vidéo ne correspond à ces filtres.</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((x) => (
        <li key={x.id} className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="relative aspect-video overflow-hidden bg-slate-900">
            {playing === x.id ? (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video src={x.videoUrl} controls autoPlay playsInline className="absolute inset-0 h-full w-full object-contain" />
            ) : (
              <button type="button" onClick={() => setPlaying(x.id)} className="group absolute inset-0 block h-full w-full" aria-label={`Lire la vidéo de ${x.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.thumbnail ? <img src={x.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 group-hover:opacity-100" /> : null}
                <span className="absolute inset-0 grid place-items-center text-4xl text-white drop-shadow">▶</span>
              </button>
            )}
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">{mmss(x.length)}</span>
          </div>
          <div className="flex flex-1 flex-col gap-3 p-3">
            <div>
              <a href={x.url} target="_blank" rel="noreferrer" className="line-clamp-2 font-semibold text-ink hover:underline">{x.title}</a>
              <p className="text-xs text-muted">
                {x.place || "—"} · {x.listingKind === "furnished" ? "Meublé" : x.transaction === "rent" ? "Location" : "Vente"}
              </p>
              <p className="text-xs text-muted">
                {x.owner ? (x.owner.url ? <a href={x.owner.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-800 hover:underline">{x.owner.name}</a> : <span className="font-semibold">{x.owner.name}</span>) : "Annonceur inconnu"}
                {" · "}envoyée le {date(x.uploadedAt)} · {x.views.toLocaleString("fr-FR")} vue{x.views > 1 ? "s" : ""} · réf. {x.appId}
              </p>
            </div>
            <BrandDownload initial={x.brand} request={() => requestBrandAction(x.id)} />
            <CaptionCopy captions={x.captions} />
            <div className="mt-auto border-t border-slate-100 pt-2"><SharedBoxes id={x.id} initial={x.shared} /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}
