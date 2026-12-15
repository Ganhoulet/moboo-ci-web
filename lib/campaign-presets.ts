// Campagnes prêtes, une par public : destinataires et textes pré-remplis (à relire avant l'envoi).
import type { Audience } from "@/app/admin/centre-marketing/campagnes/actions";

export interface CampaignPreset {
  key: string; public: string; title: string; hint: string;
  audience: Audience;
  email: { subject: string; body: string; link?: string };
  sms: string;
  /** Modèle WhatsApp conseillé (Centre commercial › WhatsApp › Textes conseillés). */
  whatsapp: { template: string; vars: string[]; buttons?: string[]; header?: "auto" };
  /** La campagne montre des biens : à choisir dans « Biens à mettre en avant ». */
  listings?: boolean;
}

export const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    key: "chercheurs", public: "Locataires et acheteurs", title: "Nouveaux biens pour leur recherche",
    hint: "Personnes qui ont déposé une demande ou enregistré une recherche. Chacune reçoit le lien de sa propre recherche.",
    audience: { source: "seekers", seekKind: "any", seekWithinDays: 90 },
    email: { subject: "{{prenom}}, de nouveaux biens pour votre recherche", body: "Bonjour {{prenom}},\n\nVous cherchez {{recherche}}. De nouveaux biens correspondent à votre recherche sur Moboo.ci.\n\nVoir les biens : {{lien_recherche}}" },
    sms: "Moboo.ci: {{prenom}}, de nouveaux biens correspondent a votre recherche. Voir: {{lien_recherche}}",
    whatsapp: { template: "recherche_biens", vars: ["{{prenom}}", "{{recherche}}"], buttons: ["{{chemin_recherche}}"] },
  },
  {
    key: "selection", public: "Locataires et acheteurs", title: "Sélection de biens en photos",
    hint: "Choisissez 3 à 10 biens : ils s’affichent en fiches dans l’e-mail et en carrousel sur WhatsApp.",
    audience: { source: "seekers", seekKind: "rent", seekWithinDays: 90 },
    email: { subject: "{{prenom}}, notre sélection de biens à {{commune|Abidjan}}", body: "Bonjour {{prenom}},\n\nVoici quelques biens disponibles en ce moment sur Moboo.ci." },
    sms: "Moboo.ci: {{prenom}}, nouveau: {{bien_titre}} a {{bien_commune}}, {{bien_prix}}. Voir: {{bien_lien}}",
    whatsapp: { template: "selection_biens", vars: ["{{prenom}}"] }, listings: true,
  },
  {
    key: "agents", public: "Agents et agences", title: "Des clients cherchent dans votre zone",
    hint: "Agents et agences. Ajoutez une commune pour viser une zone précise.",
    audience: { accountTypes: ["agent", "entreprise"] },
    email: { subject: "{{prenom}}, des clients cherchent à {{commune|Abidjan}}", body: "Bonjour {{prenom}},\n\nDes clients cherchent un logement à {{commune|Abidjan}} en ce moment. Publiez vos biens sur Moboo.ci pour recevoir leurs demandes.\n\nVotre espace : {{lien_espace}}" },
    sms: "Moboo.ci: {{prenom}}, des clients cherchent a {{commune|Abidjan}} cette semaine. Publiez vos biens: moboo.ci/mon-espace",
    whatsapp: { template: "relance_publier", vars: ["{{prenom}}", "Des clients cherchent un logement à {{commune|Abidjan}} en ce moment.", "{{lien_espace}}"] },
  },
  {
    key: "proprietaires", public: "Propriétaires", title: "Confier ou mettre à jour un bien",
    hint: "Propriétaires inscrits. Cochez « Annonces en ligne : aucune » pour ceux qui n’ont encore rien publié.",
    audience: { accountTypes: ["proprietaire"] },
    email: { subject: "{{prenom}}, votre bien mérite d’être vu", body: "Bonjour {{prenom}},\n\nPubliez votre bien gratuitement sur Moboo.ci, ou confiez-le à un agent vérifié près de chez vous.\n\nVotre espace : {{lien_espace}}" },
    sms: "Moboo.ci: {{prenom}}, publiez votre bien gratuitement ou confiez-le a un agent verifie. moboo.ci/mon-espace",
    whatsapp: { template: "relance_publier", vars: ["{{prenom}}", "Votre bien mérite d’être vu par des milliers de clients.", "{{lien_espace}}"] },
  },
  {
    key: "hotes", public: "Hôtes de meublés", title: "Remplir les dates libres",
    hint: "Annonceurs qui ont un meublé en ligne sur Moboo.ci.",
    audience: { listingKinds: ["furnished"] },
    email: { subject: "{{prenom}}, remplissez vos dates libres", body: "Bonjour {{prenom}},\n\nActivez la réservation en ligne de vos meublés avec Moboo Resi : vos clients paient un acompte et vos dates libres se remplissent.\n\nVotre espace : {{lien_espace}}" },
    sms: "Moboo.ci: {{prenom}}, activez vos promotions dans Moboo Resi pour remplir vos dates libres.",
    whatsapp: { template: "offre_speciale", vars: ["{{prenom}}", "Activez la réservation en ligne de vos meublés avec Moboo Resi pour remplir vos dates libres.", "{{lien_espace}}"] },
  },
  {
    key: "voyageurs", public: "Voyageurs", title: "Offre de week-end",
    hint: "Clients qui ont déjà réservé un meublé via Moboo.ci. Ajoutez des biens à mettre en avant.",
    audience: { source: "clients", clientKind: "stay" },
    email: { subject: "{{prenom}}, et si vous repartiez ce week-end ?", body: "Bonjour {{prenom}},\n\nDe nouveaux meublés vous attendent sur Moboo.ci pour votre prochain séjour." , link: "https://moboo.ci/annonces?transaction=furnished&reservable=1" },
    sms: "Moboo.ci: {{prenom}}, de nouveaux meubles vous attendent pour ce week-end. Reservez: moboo.ci/meubles",
    whatsapp: { template: "selection_biens", vars: ["{{prenom}}"] }, listings: true,
  },
  {
    key: "espaces", public: "Espaces événementiels", title: "Samedis encore libres",
    hint: "Propriétaires d’espaces sur Moboo Event.",
    audience: { source: "hosts", hostApp: "event" },
    email: { subject: "{{prenom}}, vos samedis libres peuvent se remplir", body: "Bonjour {{prenom}},\n\nLa saison des mariages arrive. Vérifiez vos tarifs et vos dates libres dans Moboo Event pour recevoir plus de demandes." },
    sms: "Moboo.ci: {{prenom}}, la saison des mariages arrive. Verifiez vos dates libres dans Moboo Event.",
    whatsapp: { template: "offre_speciale", vars: ["{{prenom}}", "La saison des mariages arrive : vérifiez vos dates libres dans Moboo Event.", "https://event.moboo.ci"] },
  },
  {
    key: "annonceurs", public: "Prestataires et annonceurs", title: "Forfaits et publicité",
    hint: "Comptes qui ont au moins une annonce en ligne.",
    audience: { listings: "with" },
    email: { subject: "{{prenom}}, plus de visibilité pour vos annonces", body: "Bonjour {{prenom}},\n\nMettez vos annonces en tête des résultats avec les forfaits et la publicité Moboo.ci.", link: "https://moboo.ci/forfaits" },
    sms: "Moboo.ci: {{prenom}}, mettez vos annonces en tete des resultats: moboo.ci/forfaits",
    whatsapp: { template: "offre_speciale", vars: ["{{prenom}}", "Mettez vos annonces en tête des résultats avec les forfaits Moboo.ci.", "https://moboo.ci/forfaits"] },
  },
];
