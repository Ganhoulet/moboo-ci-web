/** Identifiants de connexion renvoyés par l'API : numéro et, s'il est réel, e-mail. */
export interface ResiLogin { phone: string; email: string | null }

/** « +225… ou nom@… » : toujours un texte, jamais l'objet de l'API (React refuse de l'afficher et la page plante). */
export const loginText = (l: ResiLogin | string | null | undefined): string =>
  !l ? "" : typeof l === "string" ? l : [l.phone, l.email].filter(Boolean).join(" ou ");
