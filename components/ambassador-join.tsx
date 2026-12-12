"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { joinAmbassadorAction } from "@/app/ambassadeur/actions";

export function AmbassadorJoin() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div>
      <button type="button" disabled={pending}
        onClick={() => start(async () => { const r = await joinAmbassadorAction(); if (r.ok) router.refresh(); else setError(r.error ?? null); })}
        className="rounded-xl bg-brand-700 px-4 py-2.5 font-bold text-white hover:bg-brand-800 disabled:opacity-60">
        {pending ? "Un instant…" : "Devenir ambassadeur"}
      </button>
      {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
    </div>
  );
}
