import { API_URL } from "./api";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Commune demandée seulement à Abidjan : ailleurs, la ville suffit. */
export const inAbidjan = (city: string) => /^abidjan\b/.test(fold(city));

/** Commune lue dans le titre ou le quartier (même lecture que le serveur) ; null si rien ou si le serveur ne répond pas. */
export async function guessCommune(q: { title: string; quartier: string; city: string }): Promise<{ commune: string | null; choices: string[] } | null> {
  try {
    const r = await fetch(`${API_URL}/marketplace/commune-guess?${new URLSearchParams(q)}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = await r.json();
    const d = j?.data ?? j;
    return { commune: d?.commune ?? null, choices: Array.isArray(d?.choices) ? d.choices : [] };
  } catch {
    return null;
  }
}
