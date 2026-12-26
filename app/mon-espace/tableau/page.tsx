import type { Metadata } from "next";
import { EspaceHome } from "../home";

export const metadata: Metadata = { title: "Tableau de bord", robots: { index: false } };

/** Tableau de bord, ouvert depuis la page « Compte » du téléphone. */
export default function Page() {
  return <EspaceHome />;
}
