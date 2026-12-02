import type { Metadata } from "next";
import { KycCapture } from "@/components/kyc-capture";
import { openKyc, submitKyc } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vérifier mon identité | Moboo", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * Page ouverte par le QR code (téléphone) ou « Continuer sur le web » (webcam) :
 * photo du recto, du verso, puis selfie avec le geste demandé. Aucune connexion requise :
 * le lien est unique, lié au compte et expire au bout de quelques minutes.
 */
export default async function KycPage({ params }: { params: { token: string } }) {
  const r = await openKyc(params.token);
  return (
    <div className="container-page max-w-lg py-6 sm:py-10">
      <p className="text-sm text-muted">Moboo · vérification d’identité</p>
      {r.ok ? (
        <KycCapture info={r.data} send={submitKyc.bind(null, params.token)} />
      ) : (
        <div className="mt-4 rounded-2xl bg-white p-6 shadow-card">
          <h1 className="font-display text-2xl font-extrabold text-ink">Lien indisponible</h1>
          <p className="mt-2 text-muted">{r.error}</p>
        </div>
      )}
      <p className="mt-6 text-xs text-muted">
        Vos photos sont envoyées dans un espace privé : elles ne sont jamais publiées et sont effacées automatiquement après la durée de conservation. Seule l’équipe de vérification de Moboo y a accès.
        {r.ok && r.data.provider ? ` Pour un contrôle automatique, elles sont aussi transmises à notre prestataire de vérification d’identité (${r.data.provider})${r.data.provider === "Didit" ? ", qui ne les conserve pas" : ""}.` : ""}
      </p>
    </div>
  );
}
