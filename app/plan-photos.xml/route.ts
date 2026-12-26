import { SITE_URL } from "@/lib/structured-data";
import { getListingUrls } from "@/lib/seo";
import { photoUrl } from "@/lib/img";
import { photoSitemap } from "@/lib/photo-sitemap";

export const dynamic = "force-dynamic";

/** Plan des photos (Google Images) : les premières photos de chaque annonce en ligne. Annoncé dans robots.txt. */
export async function GET() {
  return new Response(photoSitemap(await getListingUrls(), SITE_URL, photoUrl), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
