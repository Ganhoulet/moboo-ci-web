// Account managers : petites aides d'affichage partagées (pages serveur et composants).
export const fcfa = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Math.round(n || 0))} F`;
export const since = (min: number) => (min < 60 ? `${min} min` : min < 1440 ? `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ""}` : `${Math.floor(min / 1440)} j`);

/** Tutoriel « Accueillir votre client » (guide Moboo Resi) envoyé aux hôtes par WhatsApp. */
export const ARRIVAL_GUIDE_URL = "https://resi.moboo.ci/guides/accueillir-un-client";

/** Tutoriels Moboo Resi pour les hôtes : la page pas à pas (captures) et sa vidéo, à envoyer par WhatsApp. */
const RESI = "https://resi.moboo.ci";
export type HostTutorial = { key: string; label: string; when: string; page: string; video?: string; intro: string };
export const HOST_TUTORIALS: HostTutorial[] = [
  { key: "publier", label: "Publier son logement", when: "L’hôte vient de s’inscrire et n’a pas encore d’annonce.",
    page: `${RESI}/guides/publier-son-logement`, video: `${RESI}/tuto-arrivee/video-publier.mp4`,
    intro: "voici comment publier votre logement sur Moboo.ci depuis l’application Moboo Resi (photos, description, adresse, prix)." },
  { key: "reservation", label: "Recevoir une réservation", when: "Son annonce est en ligne : il va recevoir ses premières demandes.",
    page: `${RESI}/guides/recevoir-une-reservation`, video: `${RESI}/tuto-arrivee/video-reservation.mp4`,
    intro: "voici comment répondre à une demande de réservation : vous confirmez la disponibilité, le client paie son acompte sur Moboo.ci, puis vous recevez son contact." },
  { key: "arrivee", label: "Accueillir le client (arrivée)", when: "Un client arrive bientôt chez lui.",
    page: ARRIVAL_GUIDE_URL, video: `${RESI}/tuto-arrivee/video-arrivee-depart.mp4`,
    intro: "voici comment enregistrer l’arrivée de votre client avec son code à 6 chiffres : c’est ce qui débloque votre argent." },
  { key: "depart", label: "Faire le départ du client", when: "Un séjour se termine.",
    page: `${RESI}/guides/faire-le-depart-du-client`, video: `${RESI}/tuto-arrivee/video-arrivee-depart.mp4`,
    intro: "voici comment faire le départ de votre client : état des lieux, caution et facture." },
  { key: "qr", label: "Fiche QR code du logement", when: "Il vient d’ajouter un logement : à coller dans l’appartement avant le premier client.",
    page: `${RESI}/guides/fiche-qr-code-du-logement`, video: `${RESI}/tuto-arrivee/video-qr-code.mp4`,
    intro: "voici comment imprimer la fiche QR code de votre logement et la coller dans l’appartement : le client la scanne et trouve le WiFi, les règles et vos services." },
  { key: "lien", label: "Lien de réservation personnel", when: "Il a ses propres clients et un forfait : il peut les faire réserver et payer leur avance.",
    page: `${RESI}/guides/encaisser-avec-votre-lien-de-reservation`,
    intro: "voici comment créer votre lien de réservation, faire payer l’avance à vos propres clients et suivre votre solde." },
  { key: "apporteurs", label: "Apporteurs d’affaires", when: "Des démarcheurs lui envoient des clients.",
    page: `${RESI}/guides/apporteurs-d-affaires`,
    intro: "voici comment donner un code et un lien à vos apporteurs d’affaires, suivre leurs clients et payer leurs commissions." },
];
/** Message WhatsApp prêt à envoyer : la vidéo d'abord, puis le pas-à-pas en images. */
export const hostTutorialMessage = (t: HostTutorial, hostName?: string | null) =>
  `Bonjour${hostName ? ` ${hostName}` : ""}, ici l’équipe Moboo.ci : ${t.intro}\n\n${t.video ? `En vidéo : ${t.video}\n` : ""}En images, étape par étape : ${t.page}`;
