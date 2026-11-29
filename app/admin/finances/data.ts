import "server-only";
import { authedFetch } from "@/lib/server-api";

/** Données de la rubrique Finances (API : /site/admin/finance/*). Montants en FCFA. */
export type Statut = "paye" | "en_attente" | "echoue" | "annule" | "rembourse";

export interface FinanceRow {
  key: string; source: string; id: string;
  date: string; createdAt: string; paidAt: string | null;
  sens: "entree" | "sortie"; categorie: "moboo" | "tiers";
  produit: string; app: string; libelle: string;
  contrepartie: string; telephone: string | null;
  montant: number; commission: number; frais: number | null; net: number | null;
  prestataire: string; moyen: string | null; reference: string | null;
  statut: Statut; statutBrut: string; test: boolean;
}

export interface Group { label: string; count: number; entrees: number; sorties: number; commission: number; frais: number }
export interface Totals {
  encaisse: number; reverse: number; chiffreAffaires: number; argentTiers: number;
  frais: number; fraisInconnus: number; nbPayes: number; nbEnAttente: number; nbEchecs: number;
  parProduit: Group[]; parPrestataire: Group[];
}
export interface Summary {
  from: string; to: string; totals: Totals;
  sequestre: { montant: number; nb: number; versementsAFaire: number; nbVersementsAFaire: number };
  parJour: { jour: string; encaisse: number; reverse: number }[];
  recents: FinanceRow[];
}
export interface Journal {
  from: string; to: string; total: number; page: number; perPage: number; totals: Totals; items: FinanceRow[];
  filters: { produits: { value: string; label: string }[]; prestataires: string[] };
}
export interface Sub {
  key: string; app: string; client: string; telephone: string | null; forfait: string; statut: string;
  debut: string | null; fin: string | null; dernierPaiement: string | null; montant: number | null;
}

const qs = (p: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : "";
};

export async function getSummary(p: Record<string, string | undefined>): Promise<Summary | null> {
  const { ok, data } = await authedFetch(`/site/admin/finance/summary${qs(p)}`, { method: "GET" });
  return ok ? data : null;
}
export async function getJournal(p: Record<string, string | undefined>): Promise<Journal | null> {
  const { ok, data } = await authedFetch(`/site/admin/finance/journal${qs(p)}`, { method: "GET" });
  return ok ? data : null;
}
export async function getEntry(source: string, id: string): Promise<{ row: FinanceRow; events: { at: string; label: string }[] } | null> {
  const { ok, data } = await authedFetch(`/site/admin/finance/entry/${encodeURIComponent(source)}/${encodeURIComponent(id)}`, { method: "GET" });
  return ok ? data : null;
}
export async function getSubscriptions(p: Record<string, string | undefined>): Promise<{ total: number; counts: Record<string, number>; items: Sub[] } | null> {
  const { ok, data } = await authedFetch(`/site/admin/finance/subscriptions${qs(p)}`, { method: "GET" });
  return ok ? data : null;
}
