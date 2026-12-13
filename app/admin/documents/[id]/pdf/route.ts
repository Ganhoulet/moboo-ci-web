import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { pdfOfPreview } from "@/lib/documents/pdf";
import { getDocument } from "../../actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** Téléchargement du PDF d'un document (mêmes droits que l'éditeur : vérifiés par l'API). */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const doc = await getDocument(params.id);
  if (!doc) return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
  try {
    // Seul le jeton d'accès (courte durée) sert à relire l'aperçu, jamais celui de renouvellement.
    const at = cookies().get("moboo_at")?.value;
    const pdf = await pdfOfPreview(`${req.nextUrl.origin}/admin/documents/${encodeURIComponent(doc.id)}/imprimer`, at ? [{ name: "moboo_at", value: at }] : []);
    const name = `${doc.title} - ${doc.edition}`.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").slice(0, 120);
    // Envoyé en flux : pas de limite de taille pour les livres illustrés.
    const body = new ReadableStream({
      start(c) {
        for (let i = 0; i < pdf.length; i += 65_536) c.enqueue(pdf.subarray(i, i + 65_536));
        c.close();
      },
    });
    return new NextResponse(body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("PDF du document", params.id, e);
    return NextResponse.json({ error: "Le PDF n’a pas pu être préparé." }, { status: 500 });
  }
}
