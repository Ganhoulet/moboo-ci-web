/** « Awa Marie Koné » → prénom et nom du compte créé en réservant. */
export function nomComplet(name: string): { firstName?: string; lastName?: string } {
  const [first, ...rest] = String(name ?? "").trim().split(/\s+/);
  return { firstName: first?.slice(0, 60) || undefined, lastName: rest.join(" ").slice(0, 60) || undefined };
}
