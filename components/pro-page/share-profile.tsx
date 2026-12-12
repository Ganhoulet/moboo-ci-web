"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { beacon } from "@/lib/beacon";
import { profileLink, shareMessage } from "@/lib/profile-share";

/** QR code du profil en PNG (carte de visite, flyer, vitrine) : QR + nom + « moboo.ci ». */
async function qrPng(url: string, name: string) {
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, { width: 720, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } });
  const c = document.createElement("canvas");
  c.width = 720; c.height = 860;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(qr, 0, 0);
  g.fillStyle = "#0f172a"; g.textAlign = "center";
  g.font = "bold 40px Arial, sans-serif";
  g.fillText(name.length > 30 ? `${name.slice(0, 29)}…` : name, 360, 770);
  g.fillStyle = "#1e40af"; g.font = "bold 32px Arial, sans-serif";
  g.fillText("moboo.ci", 360, 822);
  return c.toDataURL("image/png");
}

/**
 * « Partager ce profil » (page publique) / « Partager mon profil » (Mon espace) :
 * WhatsApp avec un message prêt, lien à copier, Facebook, partage du téléphone, QR code à télécharger.
 */
export function ShareProfile({ username, name, base, mine = false, listings = 0, rating = null, variant = "button" }: {
  username: string; name: string; base: string; mine?: boolean; listings?: number;
  rating?: { note: number; count: number } | null; variant?: "button" | "card";
}) {
  const [open, setOpen] = useState(variant === "card");
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const qrUrl = profileLink(base, username, "qr");

  useEffect(() => { setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);
  useEffect(() => { if (open && !qr) void qrPng(qrUrl, name).then(setQr); }, [open, qr, qrUrl, name]);

  const counted = () => beacon({ kind: "pro-share", username });
  const msg = shareMessage({ name, mine, listings, rating });
  const wa = `https://wa.me/?text=${encodeURIComponent(`${msg}\n${profileLink(base, username, "whatsapp")}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileLink(base, username, "facebook"))}`;

  async function copy() {
    counted();
    try { await navigator.clipboard.writeText(profileLink(base, username, "copie")); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* refusé */ }
  }
  async function native() {
    counted();
    try { await navigator.share({ title: `${name} sur Moboo`, text: msg, url: profileLink(base, username, "partage") }); } catch { /* annulé */ }
  }

  const label = mine ? "Partager mon profil" : "Partager ce profil";
  const item = "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition";
  const panel = (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <a href={wa} target="_blank" rel="noopener noreferrer" onClick={counted} className={item + " bg-[#25D366] text-white hover:brightness-105"}>WhatsApp</a>
        <button type="button" onClick={() => void copy()} className={item + " border border-slate-300 text-ink hover:bg-slate-50"}>{copied ? "✓ Lien copié" : "Copier le lien"}</button>
        <a href={fb} target="_blank" rel="noopener noreferrer" onClick={counted} className={item + " bg-[#1877F2] text-white hover:brightness-105"}>Facebook</a>
        {canShare ? <button type="button" onClick={() => void native()} className={item + " border border-slate-300 text-ink hover:bg-slate-50"}>Autres applis…</button> : null}
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`QR code du profil de ${name}`} className="h-24 w-24 rounded-lg bg-white ring-1 ring-slate-200" /> : <span className="h-24 w-24 animate-pulse rounded-lg bg-slate-200" />}
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-ink">QR code du profil</p>
          <p className="text-xs text-muted">Pour une carte de visite, un flyer ou une vitrine : on le scanne avec l’appareil photo.</p>
          {qr ? <a href={qr} download={`qr-moboo-${username}.png`} onClick={counted} className="mt-1 inline-block text-xs font-bold text-brand-800 hover:underline">⬇ Télécharger le QR (PNG)</a> : null}
        </div>
      </div>
    </div>
  );

  if (variant === "card") {
    return (
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-display text-lg font-bold text-ink">{label}</h2>
        <p className="mb-3 text-sm text-muted">Envoyez votre page pro à vos clients et contacts : ils voient toutes vos annonces et peuvent vous écrire. Les visites venues de vos partages apparaissent dans vos statistiques.</p>
        {panel}
      </section>
    );
  }
  return (
    <div className="mt-2">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-2.5 text-sm font-bold text-ink transition hover:bg-slate-50">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
        {label}
      </button>
      {open ? <div className="mt-2">{panel}</div> : null}
    </div>
  );
}
