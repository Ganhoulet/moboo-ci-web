import { SITE_URL } from "@/lib/structured-data";
import { getListingUrls } from "@/lib/seo";
import { photoUrl } from "@/lib/img";
import { residencePath } from "@/lib/listing-url";
import { allEspaces, allResidences } from "@/lib/sitemap-lists";
import { photoSitemap } from "@/lib/photo-sitemap";

export const dynamic = "force-dynamic";

/** Plan des photos (Google Images) : les premières photos des annonces, des meublés et des espaces en ligne. Annoncé dans robots.txt. */
export async function GET() {
  const [listings, residences, espaces] = await Promise.all([getListingUrls(), allResidences(), allEspaces()]);
  const items = [
    ...listings,
    ...residences.map((r) => ({ path: residencePath(r), photos: Array.from(new Set(r.photos ?? [])).slice(0, 3) })),
    ...espaces.filter((e) => e.slug && e.photoPrincipaleUrl).map((e) => ({ path: `/espace/${e.slug}`, photos: [e.photoPrincipaleUrl as string] })),
  ];
  return new Response(photoSitemap(items, SITE_URL, photoUrl), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
