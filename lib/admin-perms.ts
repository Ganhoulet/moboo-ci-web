// Permissions du back-office (miroir de l'API : src/modules/site-admin/permissions.ts).
// L'API reste la seule garde : ce fichier sert à filtrer le menu et à afficher
// « Accès refusé » au lieu d'une page vide.

export type Permission =
  | "users.view" | "users.manage" | "users.access" | "users.create" | "users.edit" | "users.assign" | "backoffice" | "roles" | "audit" | "moderation" | "listings" | "realestate"
  | "verifications" | "billing" | "finance" | "disputes" | "services" | "analytics" | "marketing" | "seo" | "pages" | "app" | "settings" | "accounts" | "accounts.all" | "inbox"
  // Fonctions du poste d'account manager (réglables par rôle).
  | "am.bookings" | "am.studio" | "am.links" | "am.assist" | "am.reco" | "am.prospect" | "am.impersonate" | "am.support";

/** Permission(s) exigée(s) par chaque rubrique (préfixe d'adresse ; la plus précise gagne). */
const RULES: [string, Permission[] | "any" | "super"][] = [
  ["/admin/securite", "any"],
  ["/admin/profil", "any"],
  ["/admin/utilisateurs/demo-resi", ["users.manage"]],
  ["/admin/utilisateurs/demo-event", ["users.manage"]],
  ["/admin/utilisateurs/nouveau", ["users.create", "users.manage"]],
  ["/admin/utilisateurs", ["users.view", "users.access", "users.edit", "users.create", "users.assign", "users.manage"]],
  ["/admin/roles", ["roles"]],
  ["/admin/administrateurs", ["roles"]],
  ["/admin/journal", ["audit"]],
  ["/admin/moderation/reglages", ["moderation"]],
  ["/admin/moderation", ["moderation"]],
  ["/admin/immobilier/nouvelle", ["listings"]],
  ["/admin/immobilier/proprietaires", ["realestate"]],
  ["/admin/immobilier/listes", ["realestate"]],
  ["/admin/immobilier/equipe", ["realestate", "users.view"]],
  ["/admin/immobilier/partenaires", ["realestate"]],
  ["/admin/immobilier/api-partenaires", ["realestate"]],
  ["/admin/immobilier/avis", ["realestate"]],
  ["/admin/immobilier/pages-pros", ["realestate", "settings"]],
  ["/admin/immobilier/forfaits", ["billing"]],
  ["/admin/immobilier/factures", ["billing"]],
  ["/admin/finances", ["finance"]],
  ["/admin/immobilier", ["listings", "moderation"]],
  ["/admin/verifications", ["verifications"]],
  ["/admin/services/reglages", ["settings", "services"]],
  ["/admin/services/application", ["app", "services"]],
  ["/admin/services", ["services"]],
  ["/admin/application/reglages", ["app"]],
  ["/admin/application", ["app"]],
  ["/admin/moboo-pro", ["app"]],
  ["/admin/marketing", ["marketing"]],
  ["/admin/documents", ["marketing"]],
  ["/admin/fiches", ["marketing"]],
  ["/admin/affiches-qr/modele", ["settings"]],
  ["/admin/affiches-qr", ["marketing"]],
  ["/admin/canal-videos", ["marketing"]],
  ["/admin/ambassadeurs", ["marketing"]],
  ["/admin/centre-commercial/budget", ["settings"]],
  ["/admin/centre-commercial/conversations", ["inbox"]],
  ["/admin/centre-commercial", ["marketing"]],
  ["/admin/centre-marketing/reglages", ["settings"]],
  ["/admin/centre-marketing/canaux", ["settings"]],
  ["/admin/centre-marketing/pixels", ["settings"]],
  ["/admin/centre-marketing/messages-voyageur", ["settings"]],
  ["/admin/centre-marketing", ["marketing"]],
  ["/admin/publicite/services/reglages", ["settings"]],
  ["/admin/publicite/bourse/reglages", ["settings"]],
  ["/admin/publicite/confiance/reglages", ["settings"]],
  ["/admin/publicite/tarifs", ["settings"]],
  ["/admin/publicite", ["marketing"]],
  ["/admin/seo", ["seo"]],
  ["/admin/accueil", ["pages"]],
  ["/admin/pages-site", ["pages"]],
  ["/admin/aide", ["pages"]],
  ["/admin/professionnels/demandes", ["marketing", "pages"]],
  ["/admin/professionnels", ["pages"]],
  ["/admin/reglages", ["settings"]],
  ["/admin/statistiques/prix/reglages", ["settings"]],
  ["/admin/statistiques", ["analytics"]],
  ["/admin/intelligence/contenu", ["app"]],
  ["/admin/intelligence", ["analytics"]],
  ["/admin/sejours", ["seo"]],
  ["/admin/reservations", ["disputes"]],
  ["/admin/litiges/reglages", ["disputes"]],
  ["/admin/litiges", ["disputes"]],
  ["/admin/sante", ["settings"]],
  ["/admin/fonctionnalites", ["settings"]],
  ["/admin/formulaires", ["settings"]],
  ["/admin/comptes/reglages", ["settings"]],
  ["/admin/comptes/evenements/reglages", ["settings"]],
  ["/admin/comptes/reservations", ["am.bookings"]],
  ["/admin/comptes/sejours", ["am.bookings"]],
  ["/admin/comptes/studio/reglages", ["settings"]],
  ["/admin/comptes/studio", ["am.studio"]],
  ["/admin/comptes/liens-rapides/reglages", ["settings"]],
  ["/admin/comptes/liens-rapides", ["am.links"]],
  ["/admin/comptes/opportunites", ["am.reco"]],
  ["/admin/comptes/support", ["am.support"]],
  ["/admin/comptes", ["accounts"]],
  // Espace équipe (moboo.ci/equipe → écrans du back-office selon le rôle) : accueil ouvert à toute l'équipe.
  ["/admin/equipe", "any"],
  ["/equipe", "any"],
  ["/admin", "any"],
];

export function requiredFor(path: string): Permission[] | "any" | "super" {
  const clean = path.split("?")[0];
  const rule = RULES.find(([prefix]) => clean === prefix || clean.startsWith(prefix + "/"));
  return rule ? rule[1] : "super";
}

export function canAccess(perms: string[] | undefined, path: string): boolean {
  const need = requiredFor(path);
  if (need === "any") return true;
  const p = perms ?? [];
  if (need === "super") return p.includes("roles") && p.includes("settings");
  return need.some((x) => p.includes(x));
}

export const can = (perms: string[] | undefined, ...need: Permission[]) => need.some((x) => (perms ?? []).includes(x));
