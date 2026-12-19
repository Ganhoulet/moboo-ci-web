import { permanentRedirect } from "next/navigation";

/** Ancienne adresse des conditions (WordPress) : page du nouveau site. */
export default function OldTerms() {
  permanentRedirect("/conditions-generales");
}
