// Plan des photos : fonction pure, testée dans tests/photo-sitemap.test.mjs.

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function photoSitemap(items: { path: string; photos?: string[] }[], base: string, photoUrl: (src: string, base: string) => string): string {
  const urls = items.filter((l) => l.photos?.length).map((l) =>
    `<url><loc>${xml(base + l.path)}</loc>${Array.from(new Set(l.photos)).map((p) => `<image:image><image:loc>${xml(photoUrl(p, base))}</image:loc></image:image>`).join("")}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`;
}
