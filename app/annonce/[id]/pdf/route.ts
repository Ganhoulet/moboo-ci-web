import { NextResponse, type NextRequest } from "next/server";
import { getListing } from "@/lib/api";
import { pdfOfPage } from "@/lib/documents/pdf";
import { listingIdFrom, listingPath } from "@/lib/listing-url";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Fiche de l'annonce en PDF (bouton « Imprimer » de l'application et du site) : la page
 * imprimable, transformée en vrai fichier. Gardé une heure par le CDN. Si la fabrication
 * échoue, on ouvre la page imprimable : le client peut toujours imprimer.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const id = listingIdFrom(params.id);
  const [l, settings] = await Promise.all([getListing(id), getSiteSettings()]);
  const to = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl.origin), { status: 302, headers: { "Cache-Control": "no-store" } });
  if (!l) return to("/");
  if (!settings.print.enabled) return to(listingPath(l));
  // Une seule adresse par annonce : le PDF n'est pas refabriqué pour chaque variante de l'adresse.
  if (req.nextUrl.search || params.id !== l.id) return to(`/annonce/${l.id}/pdf`);
  try {
    const pdf = await pdfOfPage(`${req.nextUrl.origin}/annonce/${l.id}/imprimer`);
    const name = `Moboo-${l.title}`.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").replace(/-+$/, "").slice(0, 80);
    return new NextResponse(pdf as BodyInit, {
      headers: {
        "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}.pdf"`,
        "Cache-Control": "public, max-age=300, s-maxage=3600", "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    console.error("PDF de l'annonce", l.id, e);
    return to(`/annonce/${l.id}/imprimer`);
  }
}
