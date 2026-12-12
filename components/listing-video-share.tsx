"use client";

import { useEffect, useState } from "react";
import { ownerBrandRequestAction, ownerBrandStateAction, type OwnerBrand } from "@/app/mon-espace/video-actions";
import { BrandDownload, CaptionCopy } from "@/components/backoffice/video-channel";

/**
 * Mon espace › Mes annonces : l'annonceur télécharge sa vidéo avec le filigrane Moboo
 * pour la publier sur TikTok, Facebook, Instagram ou en statut WhatsApp, avec le texte prêt.
 */
export function ListingVideoShare({ listingId }: { listingId: string }) {
  const [data, setData] = useState<OwnerBrand | null>(null);
  useEffect(() => { void ownerBrandStateAction(listingId).then(setData); }, [listingId]);
  if (!data) return null;
  const wa = `https://wa.me/?text=${encodeURIComponent(data.captions.whatsapp)}`;
  return (
    <div className="mt-4 space-y-3 rounded-xl bg-brand-50/60 p-4 ring-1 ring-brand-100">
      <div>
        <p className="font-semibold text-ink">Partager la vidéo sur vos réseaux</p>
        <p className="text-xs text-muted">
          Téléchargez une copie prête pour TikTok, Facebook, Instagram ou votre statut WhatsApp : format vertical, logo Moboo,
          votre nom et le lien de l’annonce à la fin. Sur Moboo, la vidéo reste sans logo.
        </p>
      </div>
      <BrandDownload initial={data.brand} request={() => ownerBrandRequestAction(listingId)} />
      <CaptionCopy captions={data.captions} />
      <a href={wa} target="_blank" rel="noreferrer" className="inline-flex rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
        Envoyer le texte sur WhatsApp
      </a>
    </div>
  );
}
