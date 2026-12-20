"use client";

/** Signale le clic sans retarder l'ouverture (sendBeacon survit au changement de page). */
function track(payload: Record<string, string>) {
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }))) return;
  } catch { /* repli ci-dessous */ }
  fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => undefined);
}

/** Lien « Appeler » / « WhatsApp » d'une fiche, compté dans les statistiques de l'annonceur. */
export function ContactLink({ listingId, proUsername, channel, coRef, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  listingId?: string;
  /** Page d'un professionnel : retient que ce visiteur l'a contacté (droit de laisser un avis). */
  proUsername?: string;
  channel: "call" | "whatsapp";
  /** Lien d'un confrère (collaboration) : clic compté pour lui. */
  coRef?: string;
}) {
  return (
    <a
      {...props}
      onClick={(e) => { if (listingId) track({ listingId, channel, ...(coRef ? { ref: coRef } : {}) }); else if (proUsername) track({ kind: "pro-contact", username: proUsername, channel }); props.onClick?.(e); }}
    />
  );
}
