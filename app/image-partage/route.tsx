import { ImageResponse } from "next/og";
import sharp from "sharp";
import { allowedImageHost } from "@/lib/img";
import { getSeoPage } from "@/lib/seo";
import { getSeoBottom } from "@/lib/seo-bottom";
import { furnishedBottom, pageListings, shortTitle } from "@/lib/seo-listings";
import { Logo } from "@/lib/pro-og-card";
import { SHARE_SIZE, cardLines } from "@/lib/share-image";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;
const jpeg = (b: Buffer, seconds: number) => new Response(new Uint8Array(b), {
  headers: { "Content-Type": "image/jpeg", "Cache-Control": `public, max-age=${seconds}`, "CDN-Cache-Control": `public, max-age=${seconds}` },
});
/** Repli : l'image Moboo. */
const fallback = () => new Response(null, { status: 302, headers: { Location: "/opengraph-image", "Cache-Control": "public, max-age=300" } });

/** Photo recadrée en JPEG ; null si l'hôte n'est pas le nôtre, ou si la photo est absente ou illisible. */
async function photo(src: string | null | undefined, width: number, height: number): Promise<Buffer | null> {
  try {
    const u = new URL(src ?? "");
    if (!/^https?:$/.test(u.protocol) || !allowedImageHost(u.hostname)) return null;
    const r = await fetch(u, { signal: AbortSignal.timeout(6000), headers: { Accept: "image/*" }, cache: "no-store" });
    if (!r.ok || !(r.headers.get("content-type") || "").startsWith("image/") || Number(r.headers.get("content-length") || 0) > MAX_BYTES) return null;
    const input = Buffer.from(await r.arrayBuffer());
    if (input.length > MAX_BYTES) return null;
    return await sharp(input, { failOn: "none", limitInputPixels: 60_000_000 }).rotate().resize({ width, height, fit: "cover" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
  } catch {
    return null;
  }
}

/**
 * GET /image-partage?u=<photo> : photo d'une fiche, réduite pour WhatsApp et Facebook.
 * GET /image-partage?p=<page>  : carte d'une page de recherche (titre, nombre d'annonces, prix, photo).
 * Le texte vient toujours de la page elle-même, jamais de l'adresse.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const src = q.get("u");
  if (src) {
    const b = await photo(src, SHARE_SIZE.width, SHARE_SIZE.height);
    return b ? jpeg(b, 2_592_000) : fallback();
  }
  const slug = (q.get("p") || "").toLowerCase();
  const page = slug && slug.length < 160 ? await getSeoPage(slug) : null;
  if (!page || page.kind !== "landing") return fallback();
  try {
    const [list, bottom] = await Promise.all([pageListings(page), getSeoBottom(page.slug).then((b) => furnishedBottom(page.filters?.transaction, b))]);
    let pic: Buffer | null = null;
    for (const p of list.items.filter((x) => x.image).slice(0, 3)) if ((pic = await photo(p.image, 520, 630))) break;
    const lines = cardLines({ ...bottom, count: list.total || bottom?.count || 0 });
    const title = shortTitle(page.title);
    const card = new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", background: "#1e40af", color: "#ffffff" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "60px 56px" }}>
            <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>
              <div style={{ display: "flex", fontSize: title.length > 48 ? 50 : 62, fontWeight: 800, lineHeight: 1.12 }}>{title}</div>
              {lines.count ? <div style={{ display: "flex", marginTop: 34 }}><div style={{ display: "flex", background: "#ffffff", color: "#1e40af", borderRadius: 999, padding: "10px 28px", fontSize: 34, fontWeight: 800 }}>{lines.count}</div></div> : null}
              {lines.price ? <div style={{ display: "flex", fontSize: 32, marginTop: 24, opacity: 0.92 }}>{lines.price}</div> : null}
            </div>
            <Logo />
          </div>
          {pic ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`data:image/jpeg;base64,${pic.toString("base64")}`} width={520} height={630} alt="" />
          ) : null}
        </div>
      ),
      SHARE_SIZE,
    );
    return jpeg(await sharp(Buffer.from(await card.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer(), 21_600);
  } catch {
    return fallback();
  }
}
