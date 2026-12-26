import { EspaceHome } from "./home";

/**
 * Accueil de l'espace membre. Téléphone : la page « Compte » (photo, profil, menu) est affichée par la mise
 * en page (PhoneAccount) ; le tableau de bord y a sa propre page, sauf juste après l'inscription.
 */
export default function Page({ searchParams }: { searchParams: { bienvenue?: string } }) {
  return <div className={searchParams.bienvenue ? undefined : "hidden lg:block"}><EspaceHome bienvenue={!!searchParams.bienvenue} /></div>;
}
