"use client";

import { useEffect, useRef, useState } from "react";
import { Phone } from "./phone";

export interface StoryStep {
  screen: string; alt: string; title: string; text: string; points: string[];
  /** Sur téléphone, montre la capture entière : l'essentiel est en bas de l'écran. */
  full?: boolean;
}

/**
 * Visite de l'application. Ordinateur : le téléphone reste à l'écran et change de
 * capture quand on avance dans le texte. Téléphone : chaque étape montre sa capture.
 */
export function AppStory({ steps }: { steps: StoryStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    // Étape en cours : celle qui traverse le milieu de l'écran.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-50% 0px -50% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [steps.length]);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16 xl:gap-24">
      <ol>
        {steps.map((s, i) => (
          <li key={s.screen} data-step={i} ref={(el) => { refs.current[i] = el; }}
            className="border-t border-slate-200 py-12 first:border-t-0 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center lg:border-t-0 lg:py-0">
            <div className={"transition-opacity duration-500 motion-reduce:transition-none " + (active === i ? "" : "lg:opacity-40")}>
              <h3 className="max-w-[18ch] font-display text-[1.75rem] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-4xl">{s.title}</h3>
              <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-slate-600 sm:text-lg">{s.text}</p>
              <ul className="mt-6 max-w-[52ch] space-y-2.5">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-3 text-[15px] font-medium text-ink">
                    <span aria-hidden="true" className="mt-[.55em] h-2 w-2 shrink-0 rounded-full border-2 border-brand-700" />{p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={"mt-8 flex justify-center rounded-[1.75rem] bg-brand-50 px-6 pt-8 lg:hidden " + (s.full ? "pb-8" : "")}>
              <div className={"w-full max-w-[17rem] px-1 pt-1 " + (s.full ? "" : "max-h-[27rem] overflow-hidden")}><Phone screen={s.screen} alt={s.alt} /></div>
            </div>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-24 flex h-[calc(100vh-7rem)] max-h-[780px] min-h-[540px] items-center justify-center rounded-[2.5rem] bg-brand-50">
          <div className="relative h-[86%]" style={{ aspectRatio: "1262 / 2678" }}>
            {steps.map((s, i) => (
              <div key={s.screen} aria-hidden={active !== i}
                className={"absolute inset-0 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none " + (active === i ? "opacity-100" : i < active ? "-translate-y-3 opacity-0" : "translate-y-3 opacity-0")}>
                <Phone screen={s.screen} alt={s.alt} sizes="320px" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
