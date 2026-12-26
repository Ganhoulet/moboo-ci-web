"use client";

import { useEffect } from "react";
import { beacon, listingUuid } from "@/lib/beacon";

/** Annonces affichées dans une page de résultats (statistiques « apparitions » des annonceurs). */
export function ImpressionsBeacon({ ids, commune }: { ids: string[]; commune?: string | null }) {
  const key = ids.join(",");
  useEffect(() => {
    const list = ids.map(listingUuid).filter(Boolean) as string[];
    if (list.length) beacon({ kind: "impressions", ids: list.slice(0, 60), commune: commune ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois par liste affichée
  }, [key, commune]);
  return null;
}

/**
 * Vue d'une fiche : envoyée par le navigateur après 2 secondes à l'écran (un onglet resté en
 * arrière-plan ou une page préchargée ne compte pas). Le moteur en garde une par visiteur et par jour.
 */
export function ListingViewBeacon({ listingId }: { listingId: string }) {
  useEffect(() => {
    if (navigator.webdriver) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => { clearTimeout(timer); document.removeEventListener("visibilitychange", check); };
    const check = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") timer = setTimeout(() => { stop(); beacon({ kind: "view", listingId }); }, 2000);
    };
    document.addEventListener("visibilitychange", check);
    check();
    return stop;
  }, [listingId]);
  return null;
}

/** Vue de la page pro (statistiques du compte). */
export function ProViewBeacon({ username }: { username: string }) {
  useEffect(() => {
    // Visite venue d'un profil partagé (« Partager ce profil » ajoute ?src=…) : comptée à part dans les statistiques.
    const src = new URLSearchParams(window.location.search).get("src")?.toLowerCase() ?? null;
    beacon({ kind: "pro-view", username, ...(src && /^[a-z]{2,12}$/.test(src) ? { src } : {}) });
  }, [username]);
  return null;
}
