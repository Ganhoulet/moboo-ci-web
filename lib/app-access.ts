/** Application visée par un lien d'accès (« /acces-resi/<jeton>?app=event ») : nom et adresse fixes, jamais lus dans l'adresse. */
export const APP_ACCESS = {
  event: { name: "Moboo Event", url: "https://event.moboo.ci" },
  pro: { name: "Moboo Pro", url: "https://pro.moboo.ci" },
} as const;

export const appAccess = (raw: unknown) => (raw === "event" || raw === "pro" ? APP_ACCESS[raw] : null);
