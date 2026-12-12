"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { inviteLink, inviteMessage, type AmbassadorRules } from "@/lib/ambassador";

/** QR code du lien d'invitation en PNG (à imprimer ou à montrer sur le téléphone). */
async function qrPng(url: string, name: string) {
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, { width: 720, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } });
  const c = document.createElement("canvas");
  c.width = 720; c.height = 860;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(qr, 0, 0);
  g.fillStyle = "#0f172a"; g.textAlign = "center";
  g.font = "bold 36px Arial, sans-serif";
  g.fillText(`Invitation de ${name.length > 24 ? `${name.slice(0, 23)}…` : name}`, 360, 770);
  g.fillStyle = "#1e40af"; g.font = "bold 32px Arial, sans-serif";
  g.fillText("moboo.ci", 360, 822);
  return c.toDataURL("image/png");
}

/** Partage du lien d'invitation : WhatsApp (message prêt), copier, Facebook, autres applis, QR. */
export function AmbassadorShare({ code, name, base, rules }: { code: string; name: string; base: string; rules: Pick<AmbassadorRules, "welcomeCredits" | "minListings"> }) {
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const link = inviteLink(base, code);
  const msg = inviteMessage(name, rules);

  useEffect(() => { setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);
  useEffect(() => { void qrPng(inviteLink(base, code, "qr"), name).then(setQr); }, [base, code, name]);

  async function copy() {
    try { await navigator.clipboard.writeText(inviteLink(base, code, "copie")); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* refusé */ }
  }
  async function native() {
    try { await navigator.share({ title: "Rejoins Moboo.ci", text: msg, url: inviteLink(base, code, "partage") }); } catch { /* annulé */ }
  }
  const item = "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200">
        <span className="min-w-0 flex-1 truncate font-mono text-slate-700">{link.replace(/^https?:\/\//, "")}</span>
        <button type="button" onClick={() => void copy()} className="shrink-0 font-bold text-brand-800 hover:underline">{copied ? "✓ Copié" : "Copier"}</button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${msg}\n${inviteLink(base, code, "whatsapp")}`)}`} target="_blank" rel="noopener noreferrer" className={item + " bg-[#25D366] text-white hover:brightness-105"}>WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteLink(base, code, "facebook"))}`} target="_blank" rel="noopener noreferrer" className={item + " bg-[#1877F2] text-white hover:brightness-105"}>Facebook</a>
        {canShare ? <button type="button" onClick={() => void native()} className={item + " border border-slate-300 text-ink hover:bg-slate-50"}>Autres applis…</button> : null}
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt="QR code de votre lien d’invitation" className="h-24 w-24 rounded-lg bg-white ring-1 ring-slate-200" /> : <span className="h-24 w-24 animate-pulse rounded-lg bg-slate-200" />}
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-ink">QR code de votre lien</p>
          <p className="text-xs text-muted">À montrer à un confrère sur votre téléphone ou à imprimer : il le scanne et s’inscrit.</p>
          {qr ? <a href={qr} download={`invitation-moboo-${code}.png`} className="mt-1 inline-block text-xs font-bold text-brand-800 hover:underline">⬇ Télécharger le QR (PNG)</a> : null}
        </div>
      </div>
    </div>
  );
}
