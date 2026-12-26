import { listEspaces, listResidences } from "@/lib/api";

/** Toutes les pages d'une liste (100 fiches à la fois), pour les plans du site. */
async function all<T>(list: (p: { page: number; perPage: number }) => Promise<{ items: T[]; total: number }>): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await list({ page, perPage: 100 }).catch(() => null);
    if (!r?.items.length) break;
    out.push(...r.items);
    if (out.length >= r.total) break;
  }
  return out;
}

export const allResidences = () => all(listResidences);
export const allEspaces = () => all(listEspaces);
