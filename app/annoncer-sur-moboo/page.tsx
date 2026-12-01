import { permanentRedirect } from "next/navigation";

/** Ancienne adresse : l'espace annonceur vit désormais sur /annonceurs. */
export default function OldAdvertisePage() {
  permanentRedirect("/annonceurs");
}
