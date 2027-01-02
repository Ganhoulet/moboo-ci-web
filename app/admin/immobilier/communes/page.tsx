import { CommunesReview } from "@/components/backoffice/communes-review";
import { getCommunes } from "./actions";

export const dynamic = "force-dynamic";

/** Immobilier → Communes manquantes : retrouvées dans le quartier, le titre ou la ville de l'annonce. */
export default async function CommunesPage() {
  const data = await getCommunes();
  if (!data) return <p className="rounded-lg bg-white p-6 text-sm text-red-600 ring-1 ring-slate-200">Liste indisponible.</p>;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Communes manquantes</h1>
        <p className="max-w-3xl text-sm text-muted">
          Beaucoup d’annonces ont leur commune écrite dans le quartier ou dans le titre, mais pas dans le bon champ. Cette page la retrouve.
          Rien ne change sans votre clic, et tout peut être annulé.
        </p>
      </div>
      <CommunesReview data={data} />
    </div>
  );
}
