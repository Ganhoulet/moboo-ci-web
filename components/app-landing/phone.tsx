/** Écrans de la page /application : vraies captures de l'app Moboo.ci avec un compte de démonstration (public/application). */
export const SCREEN = { width: 780, height: 1696 } as const;

/**
 * Téléphone : capture réelle dans un cadre dessiné en CSS (aucune image de cadre à
 * charger). Deux tailles de fichier : 390 px pour les petits écrans, 780 px sinon.
 */
export function Phone({ screen, alt, eager = false, sizes = "(max-width: 640px) 62vw, 300px", className = "" }: {
  screen: string; alt: string; eager?: boolean; sizes?: string; className?: string;
}) {
  return (
    <div className={`relative rounded-[13.5%/6.4%] bg-[#0b1020] p-[2.6%] shadow-[0_0_0_1px_#334155,0_40px_80px_-24px_rgb(2_6_23/.55)] ${className}`}>
      <div className="relative overflow-hidden rounded-[11.6%/5.4%] bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/application/${screen}.webp`} srcSet={`/application/${screen}-390.webp 390w, /application/${screen}.webp 780w`} sizes={sizes}
          width={SCREEN.width} height={SCREEN.height} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async"
          {...(eager ? { fetchPriority: "high" as const } : {})} className="block h-auto w-full" />
      </div>
    </div>
  );
}

/** Les trois anneaux du logo Moboo, en très grand, derrière les téléphones. */
export function Rings({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 44" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2.4">
      <circle cx="24" cy="13" r="10" /><circle cx="15" cy="29" r="10" /><circle cx="33" cy="29" r="10" />
    </svg>
  );
}
