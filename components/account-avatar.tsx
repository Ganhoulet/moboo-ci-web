"use client";

import { useState } from "react";

/** Photo du compte ; si l'image ne se charge pas (lien cassé), les initiales à la place. */
export function AccountAvatar({ src, initials }: { src?: string | null; initials: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <>{initials}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />;
}
