import { uid, type Block, type DocData, type DocPage, type GalleryItem, type OfferItem } from "./types";

/**
 * Documents Moboo Resi (zone « Moboo Resi » des documents imprimables) :
 * support de formation, proposition commerciale et plaquette de tarifs.
 * Captures faites avec des données fictives. Les prix reprennent le catalogue
 * des forfaits (API : subscriptions/plans.catalog.ts) ; « À la carte » sur 1 an
 * est le montant réellement demandé au paiement (11 mois).
 */
export const IMG = "/documents/moboo-resi/";
export const GUIDES = "https://resi.moboo.ci/guides";
export const WHATSAPP = "07 89 31 13 23";
export const b = (x: Record<string, unknown>) => ({ id: uid(), ...x }) as unknown as Block;
export const page = (section: string, ...blocks: Block[]): DocPage => ({ id: uid(), section, blocks });

export const head = (kicker: string, title: string, lead = "") => b({ type: "heading", kicker, title, lead, toc: "chapter", tocLabel: "" });
export const sub = (text: string) => b({ type: "subheading", text });
export const tip = (title: string, text: string) => b({ type: "callout", tone: "tip", title, text });
export const warn = (title: string, text: string) => b({ type: "callout", tone: "warn", title, text });
export const steps = (...items: [string, string, string][]) => b({ type: "timeline", items: items.map(([when, title, text]) => ({ when, title, text })) });
export const phones = (height: number, ...items: [string, string][]) =>
  b({ type: "gallery", cols: Math.min(4, items.length), frame: "phone", height, items: items.map(([src, caption]): GalleryItem => ({ src: `${IMG}${src}.webp`, caption, pos: "top" })) });
export const shot = (src: string, caption: string, width = 100) => b({ type: "image", src: `${IMG}${src}.webp`, caption, width, frame: "shot", crop: null, markers: [], legend: "none" });
export const table = (head_: string[], rows: string[][], small = false) => b({ type: "table", head: head_, rows, small });
export const cards = (...items: [string, string][]) => b({ type: "benefits", items: items.map(([title, text]) => ({ title, text })) });
const story = (label: string, title: string, text: string) => b({ type: "story", label, title, text });
export const two = (ratio: "equal" | "wide" | "anat" | "narrow", left: Block[], right: Block[]) => b({ type: "columns", ratio, left, right });
export const flow = (...items: [string, string, boolean?][]) => b({ type: "flow", items: items.map(([label, s, accent]) => ({ label, sub: s, accent: !!accent })) });
export const checks = (...items: [string, string][]) => b({ type: "checklist", items: items.map(([tag, text]) => (tag === "#" ? { group: true, tag: "", text } : { group: false, tag, text })) });
export const qr = (url: string, caption: string) => b({ type: "qr", url, caption });

/* ───────────── 1. Support de formation (paysage) ───────────── */
export function resiFormation(): DocData {
  const step = (section: string, kicker: string, title: string, list: [string, string, string][], imgs: Block[], extra: Block[] = []) =>
    page(section, two("narrow", [head(kicker, title), steps(...list), ...extra], imgs));
  const H = 144;
  return {
    settings: { footer: "Moboo Resi · Support de formation · {date}", author: "", theme: "resi", landscape: true },
    pages: [
      page("", b({ type: "cover", tag: "Formation pratique", title: "Prendre en main\nMoboo Resi", subtitle: "Publier ses logements, recevoir des réservations, accueillir ses clients et suivre son argent. Pas à pas, écran par écran.", image: `${IMG}couverture-paysage.webp`, footLeft: "{date}", footRight: "resi.moboo.ci" })),
      page("Programme",
        head("Programme", "Ce que vous saurez faire à la fin", "Chaque module se fait sur votre propre téléphone, avec vos propres logements."),
        table(["Module", "Vous saurez", "Durée conseillée"], [
          ["1. Publier", "Mettre un logement en ligne sur Moboo.ci, avec photos, adresse et prix", "30 min"],
          ["2. Réserver", "Répondre à une demande et suivre l’acompte du client", "20 min"],
          ["3. Accueillir", "Enregistrer l’arrivée avec le code du client et retirer votre argent", "15 min"],
          ["4. Clôturer", "Faire l’état des lieux, rendre la caution, envoyer la facture", "15 min"],
          ["5. Gagner du temps", "Coller la fiche QR code, créer votre lien de réservation, suivre vos apporteurs", "25 min"],
          ["6. Piloter", "Gérer l’équipe, noter les dépenses, lire les rapports", "15 min"],
        ]),
        tip("La méthode", "Le formateur montre, vous refaites aussitôt sur votre téléphone. On ne passe à la suite que lorsque tout le monde a réussi.")),
      page("Avant de commencer",
        two("equal", [
          head("Préparation", "Avant de commencer"),
          checks(["", "**Un téléphone chargé** et une connexion Internet"], ["", "**L’application Moboo Resi** installée (Android), ou la version web sur iPhone et ordinateur"], ["", "**Votre compte** Moboo, avec votre numéro de téléphone"], ["", "**3 à 12 photos** de chaque logement, prises de jour"], ["", "**L’adresse exacte** et le prix par nuit"], ["", "**Votre numéro Mobile Money** pour recevoir votre argent"]),
        ], [
          sub("Où trouver l’application"),
          table(["Appareil", "Comment"], [["Téléphone Android", "Google Play : cherchez « Moboo Resi »"], ["Ordinateur Windows ou Mac", "Téléchargement sur resi.moboo.ci"], ["iPhone et tout navigateur", "Version web, depuis resi.moboo.ci"]]),
          qr("https://resi.moboo.ci", "Scannez pour ouvrir resi.moboo.ci et télécharger l’application."),
          tip("Sans réseau", "Consulter, saisir une réservation, une arrivée ou une dépense marche hors connexion. Les photos, les liens et les paiements demandent Internet."),
        ])),
      page("Découvrir l’application", two("narrow", [
        head("Découverte", "Deux endroits à connaître"),
        steps(["Accueil", "Votre journée en un coup d’œil", "Arrivées, départs, demandes en attente et chiffres du mois."], ["Bouton +", "Tout commence ici", "Le bouton orange, en bas au centre, ouvre les **Actions rapides** : réservation, arrivée, départ, dépense, reçu, personnel."], ["Boîte de réception", "Les demandes de clients", "L’icône en haut de l’accueil, avec une pastille quand une demande attend."]),
        tip("À retenir", "Perdu dans l’application ? Revenez à l’accueil et touchez le bouton +."),
      ], [phones(H, ["publier-bouton-publier", "L’accueil"], ["depart-actions-rapides", "Les Actions rapides, avec le bouton +"])])),
      page("Vue d’ensemble",
        head("Vue d’ensemble", "Le chemin d’une réservation Moboo.ci", "Toujours le même ordre. Si vous retenez ce schéma, vous savez utiliser l’application."),
        flow(["Vous publiez", "Module 1"], ["Le client demande", "Votre téléphone sonne"], ["Vous acceptez", "Module 2"], ["Il paie l’acompte", "30 % sur Moboo.ci", true], ["Il arrive", "Code à 6 chiffres"], ["Vous retirez", "Module 3", true], ["Il repart", "Module 4"]),
        two("equal", [tip("Ce que vous voyez, et quand", "**Avant l’acompte :** le nom du client, ses dates, le montant.\n**Après l’acompte :** son numéro de téléphone.\nLui aussi reçoit votre numéro et l’adresse exacte seulement après avoir payé.")], [warn("Où va l’argent", "L’acompte est payé **sur Moboo.ci**, jamais de la main à la main.\nMoboo le garde jusqu’à l’arrivée du client.\nLe reste du séjour se règle **directement avec vous**, à l’arrivée.")]),
        b({ type: "kpis", items: [{ value: "30 %", label: "d’acompte, payé en ligne par le client pour confirmer" }, { value: "10 %", label: "de commission Moboo.ci, sur le total du séjour" }, { value: "6 chiffres", label: "le code du client, à saisir le jour de son arrivée" }] })),
      step("Module 1 · Publier", "Module 1 · 1 sur 3", "Démarrer et ajouter les photos", [["Étape 1", "Touchez « Publier ma résidence »", "Le bouton orange, en haut de l’accueil."], ["Étape 2", "Ajoutez vos photos", "Au moins **3**, au maximum **12** : salon, chambre, cuisine, salle de bain, extérieur."], ["Étape 3", "Choisissez la couverture", "La première photo est celle que le client voit d’abord. Mettez la plus belle."]], [phones(H, ["publier-bouton-publier", "Étape 1"], ["publier-photos", "Étapes 2 et 3"])], [tip("Conseil photo", "Ouvrez les rideaux, rangez, tenez le téléphone droit et reculez dans l’angle de la pièce.")]),
      step("Module 1 · Publier", "Module 1 · 2 sur 3", "Décrire et situer le logement", [["Étape 4", "Titre et description", "Au moins 80 caractères : ambiance, quartier, points forts."], ["Étape 5", "Capacité", "Type de logement, voyageurs, chambres, lits, salles de bain."], ["Étape 6", "Localisation", "Commune, quartier, adresse, puis le point sur la carte."]], [phones(H, ["publier-logement", "Étapes 4 et 5"], ["publier-localisation", "Étape 6"])], [tip("Votre adresse reste privée", "Le client ne la reçoit qu’après avoir payé son acompte.")]),
      page("Module 1 · Publier",
        head("Module 1 · 3 sur 3", "Fixer le prix, vérifier, publier"),
        two("narrow", [
          steps(["Étape 7", "Équipements et règles", "Climatisation, Wi-Fi, parking, heures d’arrivée et de départ."], ["Étape 8", "Vos prix", "Le prix par nuit est obligatoire. Semaine, mois et caution sont en option."], ["Étape 9", "Aperçu, puis Publier", "Relisez votre annonce comme un client."], ["Étape 10", "En ligne", "Dans **Vitrine Moboo.ci** : modifier, bloquer des dates, retirer l’annonce."]),
        ], [phones(128, ["publier-apercu-publier", "Étape 9"], ["publier-vitrine-publiee", "Étape 10"])])),
      page("Module 1 · Publier",
        head("Atelier", "Une annonce qui donne envie de réserver"),
        b({ type: "dodont", good: ["Un titre précis : type, quartier, atout", "La photo du salon en couverture, prise de jour", "Les vrais équipements, rien de plus", "Le prix à la semaine et au mois pour les longs séjours", "Les dates déjà prises bloquées tout de suite"], bad: ["« Bel appartement à louer », sans quartier", "Des photos sombres ou floues", "Votre numéro de téléphone dans la description", "Un prix différent de celui annoncé au téléphone", "Laisser en ligne un logement en travaux"] }),
        two("equal", [b({ type: "example", tone: "bad", label: "À éviter", text: "Appartement meublé\nBien situé, propre, prix abordable." })], [b({ type: "example", tone: "good", label: "Bon exemple", text: "Deux pièces moderne à Riviera 2\nAppartement calme et climatisé, cuisine équipée et Wi-Fi. Résidence avec gardien, à 5 minutes des commerces." })]),
        tip("À vous de jouer", "Écrivez maintenant le titre et les deux premières phrases de votre propre annonce.")),
      step("Module 2 · Réserver", "Module 2 · 1 sur 2", "Une demande arrive : répondez vite", [["Étape 1", "Votre téléphone sonne", "Touchez **Voir la demande et répondre**."], ["Étape 2", "Lisez la demande", "Nom, dates, logement, montant. Pas encore de numéro : c’est normal."], ["Étape 3", "Accepter ou refuser", "Libre : **Accepter**. Pas libre : **Refuser**, le client est prévenu."]], [two("narrow", [phones(124, ["reservation-alerte-sonnerie", "Étape 1"])], [shot("reservation-demande", "Étapes 2 et 3 : la demande, sans le numéro du client")])], [warn("Un client qui attend va voir ailleurs", "Gardez le son activé et répondez dans les minutes qui suivent.")]),
      step("Module 2 · Réserver", "Module 2 · 2 sur 2", "De l’acceptation à la confirmation", [["Étape 4", "Le client reçoit son lien", "Il paie l’acompte sur Moboo.ci. La demande affiche **acompte à régler**."], ["Étape 5", "Il tarde ?", "Touchez **Renvoyer le lien**."], ["Étape 6", "Acompte payé", "La réservation passe en **Confirmé** dans le Planning. Le bouton **Appeler** apparaît."]], [two("equal", [shot("reservation-acompte-a-regler", "Étapes 4 et 5")], [phones(H, ["reservation-reservation-confirmee", "Étape 6"])])], [warn("Tant que l’acompte n’est pas payé", "La réservation n’est pas confirmée et le logement reste disponible.")]),
      page("Module 2 · Réserver",
        head("Exemple chiffré", "Qui paie quoi, et quand", "Un séjour de 3 nuits à 15 000 F, réservé sur Moboo.ci."),
        table(["Moment", "Ce qui se passe", "Montant"], [
          ["Réservation", "Prix total du séjour (3 × 15 000 F)", "45 000 F"],
          ["Après votre accord", "Le client paie l’acompte de 30 % sur Moboo.ci", "13 500 F"],
          ["Commission Moboo.ci", "10 % du total, prise sur l’acompte", "4 500 F"],
          ["Après l’arrivée", "Votre part de l’acompte, à retirer dans l’application", "9 000 F"],
          ["À l’arrivée", "Le client vous règle le reste, directement", "31 500 F"],
          ["**Au total pour vous**", "9 000 F + 31 500 F", "**40 500 F**"],
        ]),
        tip("Exercice", "Refaites le calcul avec votre propre prix pour 2 nuits, puis pour une semaine.")),
      page("Module 3 · Accueillir",
        head("Module 3 · 1 sur 2", "L’arrivée du client, en 10 secondes"),
        two("narrow", [
          steps(["Étape 1", "Bouton +, puis Arrivée du client", "Touchez ensuite le nom du client."], ["Étape 2", "Choisissez « Arrivée express »", "L’arrivée complète ajoute pièce d’identité, état des lieux et signature."], ["Étape 3", "Saisissez son code à 6 chiffres", "Il l’a reçu après son paiement. Vous pouvez aussi scanner son QR code."], ["Étape 4", "Encaissez le reste", "Le client vous règle le solde du séjour sur place."]),
          warn("Le code débloque votre argent", "Sans code saisi, Moboo ne sait pas que le client est arrivé. Ne l’oubliez jamais."),
        ], [two("equal", [shot("arrivee-express", "Étape 2"), shot("arrivee-enregistree", "L’arrivée est enregistrée")], [shot("arrivee-code", "Étape 3")])])),
      step("Module 3 · Accueillir", "Module 3 · 2 sur 2", "Retirer votre argent", [["Avant tout", "Enregistrez votre numéro", "**Profil**, puis **Compte de réception** : Wave, Orange Money, MTN ou Moov."], ["Étape 1", "Attendez le délai de sécurité", "Le délai exact après l’arrivée est écrit dans **Solde et retrait**."], ["Étape 2", "Touchez « Retirer »", "Entrez votre mot de passe : l’argent part vers votre numéro."]], [phones(H, ["lien-mode-de-paiement", "Compte de réception"], ["arrivee-retirer", "Solde et retrait"])], [tip("Suivre chaque réservation", "La liste en bas de l’écran dit, client par client, ce qui est en garde, disponible ou déjà versé.")]),
      page("Module 4 · Clôturer",
        head("Module 4", "Le départ du client, sans discussion"),
        two("narrow", [
          steps(["Étape 1", "Bouton +, puis Départ du client", "Touchez le nom du client."], ["Étape 2", "État des lieux de sortie", "Une photo par pièce. Facultatif, mais ces photos vous protègent."], ["Étape 3", "Dégâts et frais", "Notez le montant, sinon laissez à 0."], ["Étape 4", "Caution", "L’application calcule ce qu’il faut rendre."], ["Étape 5", "Facture", "Envoyez-la par WhatsApp ou en PDF, puis **Finaliser le départ**."]),
        ], [phones(106, ["depart-etat-des-lieux", "Étape 2"], ["depart-caution", "Étape 4"], ["depart-facture", "Étape 5"])])),
      page("Module 5 · Gagner du temps",
        head("Module 5 · 1 sur 3", "La fiche QR code, à coller dans le logement"),
        two("narrow", [
          steps(["Étape 1", "Remplissez la page visiteur", "Nom du Wi-Fi, mot de passe, règles, consignes d’arrivée."], ["Étape 2", "Mes appartements, puis QR Code", "Onglet **Fiche PDF** : télécharger ou imprimer."], ["Étape 3", "Plastifiez et collez", "À l’entrée ou près du lit."], ["Étape 4", "Le client scanne", "Wi-Fi, règles, services, panne à signaler, WhatsApp."]),
          tip("Une seule impression", "Le QR code ne change jamais. Le Wi-Fi change ? Corrigez-le dans l’application, la fiche reste bonne."),
        ], [phones(106, ["qr-fiche-imprimable", "Étape 2"], ["qr-fiche-collee-et-scan", "Étape 3"], ["qr-page-du-client", "Étape 4"])])),
      page("Module 5 · Gagner du temps",
        head("Module 5 · 2 sur 3", "Votre lien de réservation, pour vos propres clients"),
        two("narrow", [
          steps(["Étape 1", "Bouton +, puis Lien de réservation", "Un logement, une résidence ou tout votre parc."], ["Étape 2", "Demandez une avance", "Écrivez le montant, puis **Générer le lien**."], ["Étape 3", "Envoyez-le", "WhatsApp, SMS, Facebook, TikTok, statut."], ["Étape 4", "Choisissez le paiement", "**En ligne par Moboo** : 5 % de frais, retirable 24 h après. **Direct** : aucuns frais, à vous de vérifier."]),
          warn("Forfaits", "Les liens font partie des forfaits payants. L’avance en ligne est incluse à partir du forfait Pro."),
        ], [phones(106, ["lien-nouveau-lien", "Étapes 1 et 2"], ["lien-lien-cree", "Étape 3"], ["lien-mode-de-paiement", "Étape 4"])])),
      step("Module 5 · Gagner du temps", "Module 5 · 3 sur 3", "Vos apporteurs d’affaires", [["Étape 1", "Profil, puis Apporteurs & commissions", "Ajoutez le nom, le numéro WhatsApp et le taux."], ["Étape 2", "Partagez son lien et son code", "Chaque client qui réserve avec ce lien est compté pour lui."], ["Étape 3", "Payez, puis touchez « Payer »", "Vous versez la commission vous-même. L’application la note et crée la décharge."]], [phones(H, ["apporteurs-liste", "Vos apporteurs"], ["apporteurs-fiche-apporteur", "Sa fiche, son code, ses commissions"])], [tip("Fini le cahier", "Vous savez toujours qui a amené quel client, et ce que vous lui devez.")]),
      page("Module 6 · Piloter",
        head("Module 6", "Piloter sa résidence au quotidien"),
        cards(
          ["Planning", "Onglet **Planning** : tous vos logements, jour par jour. Vert : séjour en cours. Bleu : confirmé. Orange : en attente."],
          ["Réservation prise au téléphone", "Bouton **+**, puis **Nouvelle réservation** : le logement est bloqué et le montant calculé."],
          ["Dépenses", "Bouton **+**, puis **Saisir une charge** : électricité, eau, ménage, réparation, salaires."],
          ["Rapports", "Onglet **Rapports** : recettes, dépenses, bénéfice et taux d’occupation du mois."],
          ["Gérants et personnel", "**Profil** : invitez un gérant ou un membre du personnel par WhatsApp et choisissez ses droits."],
          ["Tâches", "Ménage à faire, réparation à prévoir : assignez la tâche, la personne coche quand c’est fait."],
          ["Registre des voyageurs", "Bouton **+**, puis **Registre des voyageurs** : la liste du mois, prête à exporter en PDF."],
          ["Reçus et décharges", "Bouton **+**, puis **Émettre un reçu** : un document propre à envoyer par WhatsApp."],
        ),
        tip("La bonne habitude", "Cinq minutes chaque soir : dépenses du jour, arrivées de demain, demandes en attente.")),
      page("Exercices",
        head("Exercices pratiques", "À faire avant de partir"),
        checks(["1", "**Publier** un vrai logement, avec au moins 3 photos et un prix par nuit"], ["2", "**Bloquer** deux dates déjà prises dans la Vitrine Moboo.ci"], ["3", "**Saisir** une réservation prise au téléphone et la retrouver dans le Planning"], ["4", "**Enregistrer** une arrivée, puis un départ, sur cette réservation"], ["5", "**Imprimer ou télécharger** la fiche QR code du logement, et la scanner"], ["6", "**Ajouter** votre numéro Mobile Money dans Compte de réception"], ["7", "**Créer** un lien de réservation et l’envoyer à votre voisin de table"], ["8", "**Inviter** un membre de votre équipe et lui donner une tâche"]),
        tip("Validation", "Les huit cases sont cochées ? Vous êtes autonome sur Moboo Resi.")),
      page("En cas de blocage",
        head("Dépannage", "Les questions qui reviennent"),
        table(["Ce que vous voyez", "Ce qu’il faut faire"], [
          ["« Ajoutez au moins 3 photos »", "Il manque des photos à la première étape de la publication."],
          ["« Placez votre logement sur la carte »", "Touchez la carte à l’endroit du logement, ou « Ma position » si vous y êtes."],
          ["Je ne vois pas le numéro du client", "C’est normal tant que l’acompte n’est pas payé."],
          ["Le client n’a pas reçu son lien", "Ouvrez la demande et touchez « Renvoyer le lien »."],
          ["Le code d’arrivée est refusé", "Vérifiez les 6 chiffres avec le client : ils sont sur sa page de réservation."],
          ["Le client n’est pas dans la liste des départs", "Son arrivée n’a pas été enregistrée. Faites-la d’abord."],
          ["L’argent n’est pas encore disponible", "Regardez la date écrite dans Solde et retrait, ligne par ligne."],
        ]),
        tip("Toujours bloqué ?", `Écrivez à Moboo sur WhatsApp : ${WHATSAPP}.`)),
      page("Aide-mémoire",
        head("À garder", "Aide-mémoire : je veux… je touche…"),
        table(["Je veux", "Je touche"], [
          ["Publier un logement", "Accueil → Publier ma résidence sur Moboo.ci"],
          ["Répondre à une demande", "Accueil → icône de la boîte de réception"],
          ["Noter une réservation", "+ → Nouvelle réservation"],
          ["Accueillir un client", "+ → Arrivée du client → Arrivée express → code"],
          ["Faire partir un client", "+ → Départ du client"],
          ["Noter une dépense", "+ → Saisir une charge"],
          ["Envoyer mon lien", "+ → Lien de réservation"],
          ["Imprimer la fiche QR code", "+ → Mes appartements → QR Code → Fiche PDF"],
          ["Retirer mon argent", "Profil → Solde et retrait → Retirer"],
          ["Voir mon bénéfice", "Rapports"],
        ])),
      page("Pour aller plus loin",
        head("Après la formation", "Revoir chaque étape en images", "Les tutoriels sont gratuits, en ligne, avec des vidéos courtes."),
        two("equal", [
          qr(`${GUIDES}/publier-son-logement`, "Publier votre logement"), qr(`${GUIDES}/recevoir-une-reservation`, "Recevoir une réservation"), qr(`${GUIDES}/accueillir-un-client`, "Accueillir un client et retirer"), qr(`${GUIDES}/faire-le-depart-du-client`, "Faire le départ du client"),
        ], [
          qr(`${GUIDES}/fiche-qr-code-du-logement`, "La fiche QR code du logement"), qr(`${GUIDES}/encaisser-avec-votre-lien-de-reservation`, "Votre lien de réservation"), qr(`${GUIDES}/apporteurs-d-affaires`, "Vos apporteurs d’affaires"), qr(GUIDES, "Tous les guides"),
        ])),
      page("", b({ type: "back", title: "À vous de jouer.", text: "Publiez votre premier logement aujourd’hui, pendant que tout est frais.", cta: "resi.moboo.ci", note: "Toutes les captures de ce support utilisent des données fictives.", qr: "https://resi.moboo.ci", links: [{ title: "Application", text: "Android, Windows, Mac et web" }, { title: "Tutoriels", text: "resi.moboo.ci/guides" }, { title: "Assistance WhatsApp", text: WHATSAPP }] })),
    ],
  };
}

/* ───────────── Tarifs (repris du catalogue) ───────────── */
const PLANS = [
  { name: "À la carte", size: "Par logement", six: "15 000", year: "33 000", savSix: "1 mois offert", savYear: "1 mois offert", users: "3 utilisateurs", target: "1 à 3 logements" },
  { name: "Essentiel", size: "Jusqu’à 5 logements", six: "50 000", year: "100 000", savSix: "1 mois offert", savYear: "2 mois offerts", users: "3 utilisateurs", target: "4 ou 5 logements" },
  { name: "Pro", size: "Jusqu’à 15 logements", six: "85 000", year: "170 000", savSix: "1 mois offert", savYear: "2 mois offerts", users: "Utilisateurs illimités", target: "6 à 15 logements" },
  { name: "Business", size: "Jusqu’à 50 logements", six: "150 000", year: "300 000", savSix: "1 mois offert", savYear: "2 mois offerts", users: "Utilisateurs illimités", target: "16 à 50 logements" },
];
export const offers = (d: "six" | "year", full: boolean) => b({ type: "offers", items: PLANS.map((p): OfferItem => ({
  name: p.name, duration: p.size, price: d === "six" ? p.six : p.year, unit: "F", badge: "", highlight: p.name === "Pro",
  per: d === "six" ? "pour 6 mois" : "pour 1 an",
  features: [`**${d === "six" ? p.savSix : p.savYear}**`, p.users, ...(full && (p.name === "Pro" || p.name === "Business") ? ["Avance en ligne par votre lien"] : [])],
  target: full ? `Idéal pour ${p.target}` : "",
})) });

/* ───────────── 2. Proposition commerciale (A4) ───────────── */
export function resiProposition(): DocData {
  return {
    settings: { footer: "Moboo Resi · Proposition commerciale · {date}", author: "", theme: "resi" },
    pages: [
      page("", b({ type: "cover", small: true, tag: "Proposition commerciale", title: "Vos logements\nméritent mieux\nqu’un cahier.", subtitle: "Moboo Resi : remplir, encaisser et piloter vos résidences meublées depuis votre téléphone. Offres 6 mois et 1 an.", image: `${IMG}couverture-portrait.webp`, footLeft: "{date}", footRight: "resi.moboo.ci" })),
      page("En bref",
        head("En bref", "Une application, trois résultats", "Moboo Resi est l’application des propriétaires et gérants de résidences meublées en Côte d’Ivoire. Elle publie vos logements sur Moboo.ci, reçoit les réservations et tient vos comptes."),
        b({ type: "pillars", items: [{ tag: "Remplir", accent: true, title: "Plus de réservations", text: "Vos logements visibles et réservables sur Moboo.ci, et un lien à partager à vos propres clients." }, { tag: "Encaisser", accent: false, title: "Moins de désistements", text: "Le client paie un acompte avant que la réservation soit confirmée." }, { tag: "Piloter", accent: false, title: "Des comptes clairs", text: "Recettes, dépenses et bénéfice, à jour sur votre téléphone, même à distance." }] }),
        sub("Ce que nous vous proposons"),
        table(["Durée", "À la carte", "Essentiel", "Pro", "Business"], [
          ["Logements", "Par logement", "Jusqu’à 5", "Jusqu’à 15", "Jusqu’à 50"],
          ["**6 mois**", "15 000 F", "50 000 F", "85 000 F", "150 000 F"],
          ["**1 an**", "33 000 F", "100 000 F", "170 000 F", "300 000 F"],
        ]),
        phones(86, ["publier-bouton-publier", "Votre accueil"], ["publier-vitrine-publiee", "Votre vitrine Moboo.ci"], ["arrivee-retirer", "Votre solde"])),
      page("Pourquoi",
        head("Le pourquoi", "Ce que coûte une gestion au cahier", "Rien de tout cela n’est une fatalité. Ce sont des problèmes d’organisation, et ils se répètent chaque semaine."),
        table(["La situation", "Ce qu’elle vous coûte", "Ce que fait Moboo Resi"], [
          ["Le client réserve par téléphone, puis ne vient pas", "Des nuits bloquées et perdues", "La réservation Moboo.ci n’est confirmée qu’après **l’acompte de 30 %**"],
          ["Deux clients pour le même logement", "Un client à reloger, un mauvais avis", "Un **planning unique** pour tous vos logements, partagé avec l’équipe"],
          ["« J’ai payé », capture d’écran à l’appui", "Du temps à vérifier, des erreurs", "Un **paiement en ligne** confirmé tout seul dans l’application"],
          ["Désaccord sur la caution au départ", "Une dispute, des dégâts à votre charge", "**Photos d’entrée et de sortie**, caution calculée, facture envoyée"],
          ["« C’est moi qui ai amené ce client »", "Des commissions payées deux fois", "Un **code par apporteur**, chaque client compté une seule fois"],
          ["Le Wi-Fi demandé à 23 h", "Des appels à toute heure", "Une **fiche QR code** dans le logement : Wi-Fi, règles, services"],
          ["Vous êtes en voyage", "Vous ne savez pas ce qui est entré", "Recettes et dépenses **visibles de partout**, le jour même"],
        ]),
        tip("La bonne question", "Combien de nuits avez-vous perdues ces trois derniers mois à cause d’une annulation, d’une double réservation ou d’un client jamais arrivé ?")),
      page("Comment",
        head("Le comment", "De l’annonce au retrait, en six étapes"),
        flow(["Publier", "10 minutes"], ["Recevoir", "Ça sonne"], ["Accepter", "Un geste"], ["Acompte payé", "30 % en ligne", true], ["Arrivée", "Code client"], ["Retrait", "Mobile Money", true]),
        phones(120, ["publier-apercu-publier", "**1.** Votre annonce, prête à publier sur Moboo.ci"], ["reservation-alerte-sonnerie", "**2.** Une demande fait sonner votre téléphone"], ["reservation-reservation-confirmee", "**3.** Acompte payé : la réservation est confirmée"]),
        cards(["Vous gardez la main", "Aucune réservation sans votre accord. Vous acceptez ou refusez chaque demande, et vous bloquez vos dates quand vous voulez."], ["Le client est engagé", "Il a payé avant d’obtenir votre numéro et l’adresse exacte. Il vient parce qu’il a réservé, pas parce qu’il hésite."], ["Vous êtes prévenu", "Demande, acompte payé, argent disponible : chaque étape vous envoie une notification."], ["Vous n’êtes pas seul", "Tutoriels en images, vidéos courtes et assistance sur WhatsApp."])),
      page("Remplir",
        head("Plus de clients", "Trois façons de remplir vos logements"),
        two("narrow", [
          sub("Par Moboo.ci"),
          b({ type: "text", html: "<p>Votre logement a sa fiche complète : jusqu’à 12 photos, vidéo, équipements, carte, prix à la nuit, à la semaine et au mois. Le voyageur réserve et paie son acompte en ligne.</p>" }),
          sub("Par votre propre lien"),
          b({ type: "text", html: "<p>Vos habitués, votre statut WhatsApp, votre page Facebook ou TikTok : vous envoyez <b>votre lien</b>. Le client voit les disponibilités et réserve sans vous appeler.</p>" }),
          sub("Par vos apporteurs"),
          b({ type: "text", html: "<p>Chauffeur, démarcheur, ami : chacun a son code et son lien. L’application compte ses clients et calcule sa commission, au taux que vous fixez.</p>" }),
        ], [phones(104, ["publier-localisation", "Fiche détaillée"], ["lien-lien-cree", "Votre lien, prêt à envoyer"]), phones(104, ["apporteurs-liste", "Vos apporteurs"], ["apporteurs-fiche-apporteur", "Leurs commissions"])]),
      ),
      page("Encaisser",
        head("L’argent", "Un client engagé, un argent suivi", "Exemple : un séjour de 3 nuits à 15 000 F, réservé sur Moboo.ci."),
        two("anat", [
          table(["Moment", "Montant"], [["Total du séjour", "45 000 F"], ["Acompte de 30 %, payé en ligne", "13 500 F"], ["Commission Moboo.ci (10 % du total)", "4 500 F"], ["Votre part de l’acompte, à retirer", "9 000 F"], ["Reste réglé par le client à l’arrivée", "31 500 F"], ["**Au total pour vous**", "**40 500 F**"]]),
          b({ type: "text", html: "<ul><li>L’acompte est gardé par Moboo jusqu’à l’arrivée du client, confirmée par un <b>code à 6 chiffres</b>.</li><li>Après un délai de sécurité affiché dans l’application, votre part est disponible.</li><li>Vous la retirez vers <b>Wave, Orange Money, MTN ou Moov</b>, avec votre mot de passe.</li><li>Chaque réservation a sa ligne : en garde, disponible, déjà versé.</li></ul>" }),
          tip("Avec votre propre lien", "Pour une avance de 30 000 F payée en ligne, les frais sont de 5 % : vous recevez 28 500 F, retirables 24 h après le paiement. Vous préférez être payé directement sur votre numéro ? C’est possible, sans frais Moboo."),
        ], [phones(150, ["lien-solde-en-attente", "Votre solde, réservation par réservation"])])),
      page("Gérer",
        head("Le séjour", "Une arrivée rapide, un départ sans dispute"),
        phones(120, ["depart-etat-des-lieux", "L’état des lieux, une photo par pièce"], ["depart-caution", "La caution à rendre, calculée"], ["depart-facture", "La facture, envoyée par WhatsApp"]),
        cards(["À l’arrivée", "Le code du client suffit, en 10 secondes. Si vous le souhaitez, ajoutez pièce d’identité, état des lieux et signature : l’application prépare le contrat en PDF."], ["Au départ", "Vous comparez les photos d’entrée et de sortie, vous notez les dégâts et les frais, la caution à rendre se calcule toute seule."], ["En cas de désaccord", "Photos, contrat signé, facture : le dossier parle pour vous."], ["Pour les autorités", "Le registre des voyageurs du mois se remplit au fil des arrivées et s’exporte en PDF."])),
      page("Gagner du temps",
        head("Le quotidien", "Moins d’appels, plus de contrôle"),
        two("wide", [phones(98, ["qr-fiche-collee-et-scan", "La fiche, collée dans le logement"], ["qr-page-du-client", "Ce que le client voit"]), phones(98, ["qr-je-suis-arrive", "Il prévient en un geste"], ["qr-mes-appartements", "Vos logements, d’un coup d’œil"])], [
          b({ type: "benefits", single: true, items: [{ title: "Fiche QR code", text: "Wi-Fi, règles, services, panne à signaler : le client trouve tout seul, sans installer d’application." }, { title: "Équipe", text: "Un gérant, une femme de ménage, un technicien : chacun voit ses tâches, avec les droits que vous lui donnez." }, { title: "Dépenses", text: "Électricité, eau, ménage, réparations : notées sur le moment, déduites du bénéfice." }, { title: "Rapports", text: "Chiffre d’affaires, dépenses, bénéfice et taux d’occupation du mois." }, { title: "Reçus et décharges", text: "Des documents propres, en PDF, envoyés en un geste." }, { title: "Sans réseau", text: "Saisissez une arrivée ou une dépense hors connexion : tout se met à jour au retour d’Internet." }] }),
        ])),
      page("Exemples précis",
        head("Trois propriétaires, trois calculs", "Combien de nuits pour payer l’application ?", "Les personnes et les prix à la nuit sont des exemples. Les tarifs de Moboo Resi sont les vrais."),
        story("1 logement", "Awa loue un deux-pièces à Cocody, 15 000 F la nuit", "**Son problème :** elle travaille, rate des appels et garde des dates pour des clients qui ne viennent pas.\n**Son offre :** À la carte, 6 mois, **15 000 F**. C’est le prix d’**une nuit**.\n**Ce qui change :** la demande sonne sur son téléphone, le client paie l’acompte, et elle ne bloque plus ses dates pour rien."),
        story("5 logements", "Kouassi a 5 studios à Marcory, 20 000 F la nuit", "**Son problème :** un cahier chez le gardien, des doubles réservations et des comptes refaits chaque fin de mois.\n**Son offre :** Essentiel, 1 an, **100 000 F**. C’est le prix de **5 nuits, soit une par studio et par an**.\n**Ce qui change :** le gardien et lui voient le même planning, et chaque dépense est notée le jour même."),
        story("15 logements", "Mariam gère une résidence de 15 appartements, 25 000 F la nuit", "**Son problème :** quatre employés, des démarcheurs à commissionner et un propriétaire qui demande des comptes.\n**Son offre :** Pro, 1 an, **170 000 F**. C’est le prix de **7 nuits sur toute la résidence**, ou moins de 950 F par appartement et par mois.\n**Ce qui change :** chacun a son accès, chaque commission est comptée, et les chiffres du mois se lisent sur un écran."),
        warn("Faites votre propre calcul", "Prix de l’offre ÷ votre prix à la nuit = le nombre de nuits à gagner ou à sauver. Au-delà, tout est pour vous.")),
      page("Sur tous les plans",
        head("Ce que vous y gagnez", "Un propriétaire aidé sur tous les plans"),
        table(["Plan", "Avant", "Avec Moboo Resi"], [
          ["**Revenus**", "Des logements vides entre deux appels", "Une fiche réservable en ligne, un lien à partager partout"],
          ["**Trésorerie**", "Un client qui promet de payer en arrivant", "Un acompte payé d’avance, un solde lisible"],
          ["**Temps**", "Des appels pour le prix, les dates, le Wi-Fi", "Des réponses déjà sur l’annonce et sur la fiche QR code"],
          ["**Sécurité**", "Pas de trace de qui a dormi chez vous", "Registre des voyageurs, pièce d’identité, contrat signé"],
          ["**Litiges**", "Parole contre parole", "Photos d’entrée et de sortie, caution calculée"],
          ["**Équipe**", "Des consignes oubliées", "Des tâches attribuées et cochées"],
          ["**Partenaires**", "Des commissions discutées", "Un code par apporteur, une décharge par paiement"],
          ["**Décisions**", "Une impression en fin de mois", "Le bénéfice réel du mois, dépenses déduites"],
          ["**Image**", "Un reçu écrit à la main", "Annonce soignée, facture et reçus en PDF"],
        ]),
        tip("Votre distance ne compte plus", "Vous habitez une autre ville ou un autre pays ? Vous voyez les mêmes chiffres que votre gérant, au même moment.")),
      page("Nos offres",
        head("Nos offres", "6 mois ou 1 an, un seul paiement", "Le prix ne dépend que du nombre de logements. Paiement par Mobile Money."),
        sub("Offre 6 mois"), offers("six", true),
        sub("Offre 1 an, la plus avantageuse"), offers("year", true),
        b({ type: "text", html: "<p class=\"small\">« À la carte » est calculé par logement : 2 logements pendant 6 mois = 30 000 F. Mois offerts par rapport au prix mensuel (3 000 F, 10 000 F, 17 000 F et 30 000 F). Au-delà de 50 logements : sur devis.</p>" }),
        ),
      page("Inclus et frais",
        head("En toute clarté", "Ce qui est compris, ce qui ne l’est pas"),
        two("equal", [sub("Compris dans toutes les offres"), b({ type: "text", html: "<ul><li>Publication de vos logements sur Moboo.ci</li><li>Demandes, planning et réservations directes</li><li>Arrivée, départ, état des lieux, caution</li><li>Contrats, factures, reçus et décharges en PDF</li><li>Fiche QR code de chaque logement</li><li>Lien de réservation personnel</li><li>Apporteurs d’affaires et commissions</li><li>Dépenses, rapports, registre des voyageurs</li><li>Android, Windows, Mac et version web</li></ul>" })],
          [sub("À partir du forfait Pro"), b({ type: "text", html: "<ul><li>Avance payée en ligne par votre propre lien</li><li>Nombre d’utilisateurs illimité</li></ul>" }), sub("Les frais, quand vous encaissez"), table(["Cas", "Frais"], [["Réservation venue de Moboo.ci", "10 % du séjour"], ["Votre lien, payé en ligne", "5 % du montant payé"], ["Votre lien, payé sur votre numéro", "Aucun"], ["Réservation saisie par vous", "Aucun"]])]),
        sub("Pour démarrer, deux possibilités"),
        table(["", "Seul", "Accompagné"], [["**Prix**", "Gratuit", "15 000 F, une seule fois"], ["**Ce que vous avez**", "Les tutoriels en images et en vidéo, l’aide dans l’application", "Un agent Moboo se déplace : logements et tarifs saisis, QR codes prêts à coller, équipe formée, 1 mois offert"]]),
        tip("30 jours pour essayer", "Vous créez votre compte, vous publiez, vous recevez vos premières demandes. Vous choisissez votre offre ensuite.")),
      page("Démarrer",
        head("La suite", "Opérationnel cette semaine"),
        two("narrow", [steps(["Jour 1", "Création du compte", "Application installée, logements et prix enregistrés."], ["Jour 2", "Publication", "Photos, description, carte : vos logements sont sur Moboo.ci."], ["Jour 3", "Équipe et fiches", "Gérant et personnel invités, QR codes imprimés et collés."], ["Ensuite", "Suivi", "Nous restons joignables sur WhatsApp."])],
          [b({ type: "form", title: "Bon de commande", checks: ["À la carte, nombre de logements : ______", "Essentiel (jusqu’à 5)", "Pro (jusqu’à 15)", "Business (jusqu’à 50)", "Durée : 6 mois", "Durée : 1 an", "Installation accompagnée (15 000 F)"], fields: ["Nom et prénom", "Résidence", "Téléphone WhatsApp", "Montant total", "Date"], signs: [{ title: "Le client", sub: "Signature" }, { title: "Pour Moboo", sub: "Signature et cachet" }], note: "Forfait activé après réception du paiement." })])),
      page("", b({ type: "back", title: "Votre prochain client\ncherche déjà un logement.", text: "Mettons le vôtre en ligne ensemble, aujourd’hui.", cta: "resi.moboo.ci", note: "Captures réalisées avec des données fictives. Les exemples chiffrés illustrent le calcul et ne garantissent pas un revenu.", qr: "https://resi.moboo.ci", links: [{ title: "Application", text: "Android, Windows, Mac et web" }, { title: "Tutoriels", text: "resi.moboo.ci/guides" }, { title: "WhatsApp", text: WHATSAPP }] })),
    ],
  };
}

/* ───────────── 3. Plaquette de tarifs (A4, une page) ───────────── */
export function resiTarifs(): DocData {
  return {
    settings: { footer: `resi.moboo.ci · WhatsApp ${WHATSAPP} · Tarifs {date}, en francs CFA`, author: "", theme: "resi" },
    pages: [page("Nos tarifs",
      head("Tarifs 6 mois et 1 an", "Un prix selon vos logements. Rien d’autre."),
      sub("6 mois"), offers("six", false),
      sub("1 an, la formule la plus avantageuse"), offers("year", false),
      two("equal", [sub("Compris partout"), b({ type: "text", html: "<ul><li>Publication sur Moboo.ci, demandes et planning</li><li>Arrivée, départ, état des lieux, caution</li><li>Contrats, factures et reçus en PDF</li><li>Fiche QR code et lien de réservation</li><li>Apporteurs, dépenses et rapports</li></ul>" }), b({ type: "text", html: "<p class=\"small\"><b>Pro et Business :</b> avance payée en ligne par votre propre lien. Plus de 50 logements : sur devis.</p>" })],
        [sub("Frais à l’encaissement"), table(["Cas", "Frais"], [["Réservation venue de Moboo.ci", "10 % du séjour"], ["Votre lien, payé en ligne", "5 % du montant"], ["Paiement direct chez vous", "Aucun"]], true), qr("https://resi.moboo.ci", "30 jours d’essai. Scannez pour commencer.")]),
      tip("Installation accompagnée : 15 000 F, une seule fois", "Un agent Moboo se déplace, saisit vos logements, prépare vos QR codes et forme votre équipe. 1 mois offert.")),
    ],
  };
}
