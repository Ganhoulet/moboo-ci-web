import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/settings";
import { supportContact } from "@/lib/support";

export const metadata: Metadata = {
  title: "Conditions générales d’utilisation",
  description: "Règles d’utilisation du site moboo.ci et des applications Moboo : comptes, annonces, réservations, paiements, responsabilités.",
  alternates: { canonical: "/conditions-generales" },
};
export const revalidate = 300;

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-xl font-bold text-ink">{children}</h2>;
}

/**
 * Conditions générales d'utilisation (site et applications ; lien « Conditions » de l'application).
 * Texte modifiable dans le back-office (Réglages › Légal) ; sinon le texte ci-dessous, à faire relire par un juriste.
 */
export default async function TermsPage() {
  const { legal } = await getSiteSettings();
  const contact = supportContact(legal);
  const mail = <a href={`mailto:${legal.contactEmail}`} className="font-semibold text-brand-800 hover:underline">{legal.contactEmail}</a>;

  return (
    <div className="bg-white py-10 sm:py-14">
      <article className="mx-auto max-w-3xl px-4 text-[15px] leading-7 text-slate-700 [&_li]:mt-1 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="font-display text-3xl font-extrabold text-ink">Conditions générales d’utilisation</h1>
        <p className="mt-1 text-sm text-muted">Dernière mise à jour : {legal.termsUpdated}</p>

        {legal.termsHtml?.trim() ? (
          <div className="prose-moboo mt-6" dangerouslySetInnerHTML={{ __html: legal.termsHtml }} />
        ) : (
          <>
            <p className="mt-6">
              Ces conditions encadrent l’utilisation du site <strong>moboo.ci</strong> et des applications <strong>Moboo.ci</strong>,
              <strong> Moboo Pro</strong>, <strong>Moboo Resi</strong> et <strong>Moboo Event</strong> (ensemble, « la plateforme »), éditées par
              {" "}{legal.companyName}, {legal.companyAddress}. En créant un compte ou en utilisant la plateforme, vous les acceptez.
            </p>

            <H>1. Ce que propose Moboo</H>
            <p>
              Moboo met en relation des personnes qui cherchent un logement, un bien, une résidence meublée ou un espace événementiel avec
              des particuliers, propriétaires, agents et agences qui les proposent. Moboo publie les annonces de ses utilisateurs : sauf mention
              contraire, Moboo n’est ni propriétaire des biens, ni partie aux contrats de location ou de vente conclus entre utilisateurs.
            </p>

            <H>2. Votre compte</H>
            <ul>
              <li>Le compte est personnel. Vous fournissez des informations exactes (nom, numéro de téléphone, type de compte) et les tenez à jour.</li>
              <li>Vous gardez vos codes de connexion confidentiels et nous prévenez sans délai en cas d’utilisation frauduleuse.</li>
              <li>Les comptes professionnels (agents, agences) peuvent être soumis à une vérification d’identité ou de registre du commerce.</li>
              <li>Vous pouvez supprimer votre compte à tout moment depuis <Link href="/suppression-compte" className="font-semibold text-brand-800 hover:underline">cette page</Link>.</li>
            </ul>

            <H>3. Annonces</H>
            <ul>
              <li>L’annonceur garantit qu’il a le droit de proposer le bien, que l’annonce est exacte (prix, photos, localisation, disponibilité) et qu’elle respecte la loi.</li>
              <li>Sont interdits : les annonces fictives ou en double, les biens déjà loués ou vendus, les prix trompeurs, les contenus offensants et l’usage des photos d’autrui sans autorisation.</li>
              <li>Moboo peut vérifier, modifier la présentation, masquer ou retirer une annonce, et suspendre un compte en cas de manquement ou de signalements répétés.</li>
            </ul>

            <H>4. Réservations de résidences meublées et d’espaces</H>
            <ul>
              <li>La demande de réservation est gratuite : aucun débit avant la confirmation de l’hôte ou du propriétaire.</li>
              <li>Une fois la réservation confirmée, l’acompte se paie en ligne par Mobile Money. Il est gardé par Moboo et reversé à l’hôte selon les règles affichées lors de la réservation.</li>
              <li>L’adresse exacte et le code d’arrivée sont communiqués après le paiement de l’acompte.</li>
              <li>Les conditions d’annulation et de remboursement affichées sur la fiche et au moment de réserver s’appliquent.</li>
              <li>En cas de problème à l’arrivée (logement ou salle non conforme à l’annonce), signalez-le depuis « Mes réservations » : l’équipe Moboo examine le litige.</li>
            </ul>

            <H>5. Forfaits et services payants</H>
            <p>
              Certains services (forfaits de publication, mise en avant, services Moboo) sont payants. Le prix et ce qu’il comprend sont affichés
              avant le paiement. Les paiements sont traités par nos prestataires de paiement ; Moboo ne reçoit jamais vos codes Mobile Money ni vos numéros de carte.
            </p>

            <H>6. Bon usage de la plateforme</H>
            <ul>
              <li>Ne pas collecter les coordonnées des utilisateurs pour un autre usage que la demande en cours, ni envoyer de messages non sollicités.</li>
              <li>Ne pas tenter de contourner la plateforme pour éviter les frais d’une réservation déjà engagée sur Moboo.</li>
              <li>Ne pas perturber le fonctionnement du site ou des applications (robots, extraction massive, tentatives d’intrusion).</li>
              <li>Les avis doivent refléter une expérience réelle : les faux avis sont supprimés.</li>
            </ul>

            <H>7. Responsabilité</H>
            <p>
              Moboo fait ses meilleurs efforts pour que la plateforme soit disponible et que les annonces soient fiables, sans pouvoir garantir
              l’absence d’interruption ni l’exactitude de chaque annonce publiée par un utilisateur. Avant tout paiement hors de la plateforme,
              visitez le bien et vérifiez l’identité de votre interlocuteur. Les paiements effectués en dehors de Moboo ne sont pas protégés par Moboo.
            </p>

            <H>8. Données personnelles</H>
            <p>
              Le traitement de vos données est décrit dans la <Link href="/confidentialite" className="font-semibold text-brand-800 hover:underline">politique de confidentialité</Link>.
            </p>

            <H>9. Propriété intellectuelle</H>
            <p>
              La marque Moboo, le site, les applications et leurs contenus appartiennent à {legal.companyName}. En publiant une annonce, vous autorisez
              Moboo à afficher et à diffuser ses textes, photos et vidéos sur la plateforme et pour la promouvoir.
            </p>

            <H>10. Modifications et droit applicable</H>
            <p>
              Nous pouvons faire évoluer ces conditions ; la date en haut de page indique la dernière version. En cas de changement important, vous
              êtes prévenu sur le site ou dans l’application. Ces conditions sont soumises au droit ivoirien ; en cas de litige, une solution amiable
              est recherchée avant toute action devant les juridictions d’Abidjan.
            </p>

            <H>11. Nous contacter</H>
            <p>Par e-mail : {mail}. Par téléphone ou WhatsApp : {contact.phone}.</p>
          </>
        )}
      </article>
    </div>
  );
}
